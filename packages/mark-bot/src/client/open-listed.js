// src/client/open-listed.js
function listedOpener({ list, open, refresh, current }) {
  let drop = () => {
  };
  return (target) => {
    drop();
    drop = () => {
    };
    const listed = () => list.getSnapshot().byId?.[target] !== void 0;
    if (listed()) {
      open(target);
      return;
    }
    const from = current?.();
    const off = list.subscribe(() => {
      if (current?.() !== from) {
        off();
        drop = () => {
        };
        return;
      }
      if (!listed()) return;
      off();
      drop = () => {
      };
      open(target);
    });
    drop = off;
    refresh?.();
  };
}

