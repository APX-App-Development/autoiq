// Capture before starting I/O, including the initial model download.
export function editTracker() {
  let revision = 0;
  return {
    changed() { revision++; },
    capture() {
      const start = revision;
      return {
        current: () => start === revision,
        check() {
          if (start !== revision)
            throw Error("Your build changed while loading. Newer edits kept. Select again to retry.");
        },
      };
    },
  };
}
