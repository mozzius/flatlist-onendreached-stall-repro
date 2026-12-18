/**
 * @format
 */

import { FlatList, Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';

const VIEWPORT = 800;
const ROW = 400;

function Feed({ rows, onEndReached }: { rows: number; onEndReached: () => void }) {
  return (
    <FlatList
      data={Array.from({ length: rows }, (_, i) => i)}
      keyExtractor={item => String(item)}
      renderItem={({ item }) => <Text>{item}</Text>}
      onEndReached={onEndReached}
      onEndReachedThreshold={2}
    />
  );
}

/*
 * Native events are sent by hand: the list's layout, each cell's layout and
 * the content size, in the order the platform sends them.
 *
 * Fails on react-native 0.89.1: onEndReached is called once, not twice.
 */
test('onEndReached is called again after a page that keeps the user within the threshold', async () => {
  jest.useFakeTimers();
  const onEndReached = jest.fn();
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <Feed rows={3} onEndReached={onEndReached} />,
    );
  });
  const list = () => renderer.root.findByType(FlatList).instance._listRef;
  const cellLayout = (index: number) =>
    list()._onCellLayout(
      { nativeEvent: { layout: { x: 0, y: index * ROW, width: 400, height: ROW } } },
      String(index),
      index,
    );

  await ReactTestRenderer.act(() => {
    list()._onLayout({
      nativeEvent: { layout: { x: 0, y: 0, width: 400, height: VIEWPORT } },
    });
    [0, 1, 2].forEach(cellLayout);
    list()._onContentSizeChange(400, 3 * ROW);
  });
  // 400px from the end, threshold 1600px.
  expect(onEndReached).toHaveBeenCalledTimes(1);

  // The fetch returns one more row. initialNumToRender (10) already covers
  // it, so it mounts with this render, before the render window reaches it.
  await ReactTestRenderer.act(() => {
    renderer.update(<Feed rows={4} onEndReached={onEndReached} />);
  });
  await ReactTestRenderer.act(() => {
    cellLayout(3);
    list()._onContentSizeChange(400, 4 * ROW);
  });
  // The window catches up to row 3. Nothing changes natively, so no event
  // follows.
  await ReactTestRenderer.act(() => {
    jest.runAllTimers();
  });
  expect(list().state.cellsAroundViewport.last).toBe(3);

  // The user is resting 800px from the end, within the 1600px threshold.
  expect(onEndReached).toHaveBeenCalledTimes(2);
});
