export function deferRender(render: () => null) {
  return () => render();
}
