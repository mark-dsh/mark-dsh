// src/client/tour-measure.js
var createMeasurement = () => {
  const counter = createMissCounter();
  let stepKey = "";
  return {
    // One step of one page; moving anywhere starts the count again.
    setStep(key) {
      stepKey = key;
    },
    // Scrolling, animation ends and DOM updates only measure.
    geometry() {
      return counter.geometry();
    },
    peek() {
      return counter.peek();
    },
    // The measurement pass that may count a miss.
    // Returns { skip, seen, nextIndex } — nextIndex is null unless the guide must move.
    tick({ found, formOpen, index, total }) {
      counter.setForm(formOpen);
      const verdict = counter.recheck(found === true, stepKey);
      return {
        skip: verdict.skip,
        seen: verdict.seen,
        nextIndex: verdict.skip ? nextStepAfterMiss(index, total) : null
      };
    }
  };
};

