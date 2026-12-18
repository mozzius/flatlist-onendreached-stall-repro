# FlatList `onEndReached` isn't called again when the render window reaches the end without a native event

Upstream issue: https://github.com/react/react-native/issues/61167

Reproducer for `VirtualizedList` on `react-native@0.89.1` (also seen on 0.88.1).

`_maybeCallOnEdgeReached` only fires `onEndReached` when `cellsAroundViewport.last === itemCount - 1`. Without `getItemLayout`, it only runs on native events: scroll, layout and content-size changes. `componentDidUpdate` only re-checks when `getItemLayout` is set.

If a new row is already mounted when `data` changes (for example, it's inside `initialNumToRender`), its content-size event arrives while `cellsAroundViewport.last` still points at the old last row, so that check is skipped. The window then catches up to the new last row, but nothing changes natively, so no event follows. `onEndReached` isn't called again until the user scrolls, even though they are resting within `onEndReachedThreshold`.

## Run it

- **Jest (no device needed):** `cd ReproducerApp && yarn && yarn test`. The test in [`__tests__/App.test.tsx`](ReproducerApp/__tests__/App.test.tsx) sends the native events by hand and fails: `onEndReached` is called 1 time, not 2.
- **App:** `cd ReproducerApp && yarn && (cd ios && bundle install && bundle exec pod install) && yarn ios`. [`App.tsx`](ReproducerApp/App.tsx) shows two lists that each start with 3 rows and load 1 more row from `onEndReached`, up to 8. Don't touch the screen:
  - The left list, without `getItemLayout`, gets stuck before 8 rows. On an iPhone 18 Pro simulator (iOS 27.3) it stopped at 7 rows on every launch. Earlier pages get through when the window update happens to commit before the content-size event.
  - The right list, with `getItemLayout`, loads all 8.
  - Scrolling the left list by a pixel gets it going again.

![screenshot](screenshot.png)

## Possible fix

Also re-check the edges when the render window changes:

```diff
-  componentDidUpdate(prevProps: VirtualizedListProps) {
+  componentDidUpdate(prevProps: VirtualizedListProps, prevState: State) {
...
-    if (getItemLayout != null) {
+    if (
+      getItemLayout != null ||
+      this.state.cellsAroundViewport !== prevState.cellsAroundViewport
+    ) {
       this._maybeCallOnEdgeReached();
     }
```

With that change, the Jest test passes, and in the app the left list loads all 8 rows.

Found by model-checking `VirtualizedList` with [TLA-ts](https://tla-ts.com).
