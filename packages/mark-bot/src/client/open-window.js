// src/client/open-window.js
function reserveWindow() {
  if (window.dshDesktop !== void 0) return { go: (url) => {
    window.open(url, "_blank");
    return true;
  }, close: () => {
  } };
  const reserved = window.open("", "_blank");
  if (reserved !== null) reserved.opener = null;
  return {
    go: (url) => {
      if (reserved === null) return false;
      reserved.location.href = url;
      return true;
    },
    close: () => {
      reserved?.close();
    }
  };
}
var openPage = (url) => reserveWindow().go(url);

