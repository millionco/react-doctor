// rule: effect-needs-cleanup
// verdict: pass
// weakness: name-heuristic
// source: synthetic private subscribe command regression

const actions = {
  async subscribe() {
    return true;
  },
};

export const SubscribeCommand = () => (
  <button
    onClick={async () => {
      await actions.subscribe();
    }}
  >
    Confirm
  </button>
);
