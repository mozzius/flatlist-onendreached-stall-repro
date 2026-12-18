/**
 * FlatList stops calling onEndReached when the render window reaches the last
 * row without a native event.
 *
 * Both lists start with 3 rows and load 1 more row from onEndReached, up to
 * 8. Every row fits inside initialNumToRender (10), so an appended row is
 * already mounted by the initial render region when `data` changes. Its
 * content-size event arrives while `cellsAroundViewport.last` is still the
 * old last index, so _maybeCallOnEdgeReached skips it. The window then
 * catches up to the new last row, but nothing changes natively, so no
 * scroll/layout/content-size event follows. componentDidUpdate only re-checks
 * the edges when getItemLayout is set.
 *
 * Whether a given page gets stuck depends on whether the window update
 * commits before or after that content-size event.
 *
 * Expected: both lists load all 8 rows without any scrolling.
 * Actual: the left list (no getItemLayout) gets stuck before 8 rows until you
 * scroll it (at 7 rows on an iPhone 18 Pro simulator, every launch). The
 * right list (with getItemLayout) loads all 8.
 *
 * @format
 */

import { useState } from 'react';
import { FlatList, StatusBar, StyleSheet, Text, View } from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

const ROW_HEIGHT = 150;
const TOTAL_ROWS = 8;

function Feed({ withGetItemLayout }: { withGetItemLayout: boolean }) {
  const [rows, setRows] = useState(3);
  const [calls, setCalls] = useState(0);

  const onEndReached = () => {
    setCalls(c => c + 1);
    // Simulated network fetch of the next page (1 row).
    setTimeout(() => setRows(r => Math.min(TOTAL_ROWS, r + 1)), 300);
  };

  return (
    <View style={styles.column}>
      <Text style={styles.label}>
        {withGetItemLayout ? 'with getItemLayout' : 'no getItemLayout'}
        {'\n'}rows: {rows} / {TOTAL_ROWS}
        {'\n'}onEndReached calls: {calls}
      </Text>
      <FlatList
        style={styles.list}
        data={Array.from({ length: rows }, (_, i) => i)}
        keyExtractor={item => String(item)}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowText}>row {item}</Text>
          </View>
        )}
        onEndReached={onEndReached}
        onEndReachedThreshold={2}
        getItemLayout={
          withGetItemLayout
            ? (_, index) => ({
                length: ROW_HEIGHT,
                offset: ROW_HEIGHT * index,
                index,
              })
            : undefined
        }
      />
    </View>
  );
}

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.container}>
        <Feed withGetItemLayout={false} />
        <Feed withGetItemLayout={true} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'white',
  },
  column: {
    flex: 1,
    borderRightWidth: 1,
    borderColor: '#ccc',
  },
  label: {
    padding: 8,
    fontSize: 14,
  },
  list: {
    flex: 1,
  },
  row: {
    height: ROW_HEIGHT,
    borderTopWidth: 1,
    borderColor: '#ccc',
    padding: 8,
  },
  rowText: {
    fontSize: 18,
  },
});

export default App;
