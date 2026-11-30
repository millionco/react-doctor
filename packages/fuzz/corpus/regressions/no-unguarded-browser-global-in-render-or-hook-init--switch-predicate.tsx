export const ScreenWidth = () => {
  switch (true) {
    case typeof window !== "undefined":
      return <output>{window.innerWidth}</output>;
    default:
      return null;
  }
};
