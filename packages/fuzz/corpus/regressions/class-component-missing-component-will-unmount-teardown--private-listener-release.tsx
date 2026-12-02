// rule: class-component-missing-component-will-unmount-teardown
// weakness: alias-guard
// source: authored regression
import { Component } from "react";

class CapturedListener extends Component {
  #target = document.body;
  #handle = () => {};

  componentDidMount() {
    if (this.#target) this.#target.addEventListener("click", this.#handle);
  }

  componentWillUnmount() {
    if (this.#target) this.#target.removeEventListener("click", this.#handle);
  }

  render() {
    return <section />;
  }
}

export const View = () => <CapturedListener />;
