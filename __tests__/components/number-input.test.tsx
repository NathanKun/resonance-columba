import NumberInput from "@/app/components/route-page/number-input";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useState } from "react";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function Harness() {
  const [inputs, setInputs] = useState({ bargain: 3, raise: 3 });
  return (
    <div>
      <NumberInput
        label="单程砍价次数上限"
        value={inputs.bargain}
        min={0}
        max={8}
        step={1}
        defaultValue={0}
        type="integer"
        setValue={(newValue) => setInputs((prev) => ({ ...prev, bargain: newValue }))}
      />
      <NumberInput
        label="单程抬价次数上限"
        value={inputs.raise}
        min={0}
        max={8}
        step={1}
        defaultValue={0}
        type="integer"
        setValue={(newValue) => setInputs((prev) => ({ ...prev, raise: newValue }))}
      />
      <div data-testid="committed">{`${inputs.bargain}-${inputs.raise}`}</div>
    </div>
  );
}

function MinHarness() {
  const [value, setValue] = useState(100);
  return (
    <div>
      <NumberInput
        label="货舱大小"
        value={value}
        min={100}
        max={3000}
        step={1}
        defaultValue={500}
        type="integer"
        setValue={setValue}
      />
      <div data-testid="min-committed">{value}</div>
    </div>
  );
}

test("typing without blur keeps the draft uncommitted", () => {
  const { getAllByRole, getByTestId } = render(<Harness />);
  const [bargainInput] = getAllByRole("spinbutton");

  fireEvent.focus(bargainInput);
  fireEvent.change(bargainInput, { target: { value: "8" } });

  expect(getByTestId("committed").textContent).toBe("3-3");
});

test("moving focus to the second input commits the first input's draft", () => {
  const { getAllByRole, getByTestId } = render(<Harness />);
  const [bargainInput, raiseInput] = getAllByRole("spinbutton");

  // type a draft into the first input
  fireEvent.focus(bargainInput);
  fireEvent.change(bargainInput, { target: { value: "8" } });

  // moving focus to the second input blurs the first one (browser behavior)
  fireEvent.blur(bargainInput);
  fireEvent.focus(raiseInput);
  expect(getByTestId("committed").textContent).toBe("8-3");

  // type and blur the second input
  fireEvent.change(raiseInput, { target: { value: "7" } });
  fireEvent.blur(raiseInput);
  expect(getByTestId("committed").textContent).toBe("8-7");
});

test("auto-commits the draft after typing pauses", () => {
  vi.useFakeTimers();
  const { getAllByRole, getByTestId } = render(<Harness />);
  const [bargainInput] = getAllByRole("spinbutton");

  fireEvent.focus(bargainInput);
  fireEvent.change(bargainInput, { target: { value: "8" } });
  expect(getByTestId("committed").textContent).toBe("3-3");

  act(() => {
    vi.advanceTimersByTime(700);
  });
  expect(getByTestId("committed").textContent).toBe("8-3");
});

test("auto-commits a spinner change that neither focuses the input nor fires input events (Firefox)", () => {
  vi.useFakeTimers();
  const { getAllByRole, getByTestId } = render(<Harness />);
  const bargainInput = getAllByRole("spinbutton")[0] as HTMLInputElement;

  // Firefox spinner click: DOM value changes and only a click event is delivered;
  // the input never receives focus, so no React onChange/input event fires.
  bargainInput.value = "8";
  fireEvent.click(bargainInput);
  act(() => {
    vi.advanceTimersByTime(0);
  });
  expect(getByTestId("committed").textContent).toBe("3-3");

  act(() => {
    vi.advanceTimersByTime(700);
  });
  expect(getByTestId("committed").textContent).toBe("8-3");
});

test("pressing enter commits the draft immediately", () => {
  const { getAllByRole, getByTestId } = render(<Harness />);
  const [bargainInput] = getAllByRole("spinbutton");

  fireEvent.focus(bargainInput);
  fireEvent.change(bargainInput, { target: { value: "8" } });
  fireEvent.keyDown(bargainInput, { key: "Enter" });

  expect(getByTestId("committed").textContent).toBe("8-3");
});

test("auto-commit skips empty drafts while clearing the field", () => {
  vi.useFakeTimers();
  const { getAllByRole, getByTestId } = render(<Harness />);
  const [bargainInput] = getAllByRole("spinbutton");

  fireEvent.focus(bargainInput);
  fireEvent.change(bargainInput, { target: { value: "" } });
  act(() => {
    vi.advanceTimersByTime(700);
  });

  // an empty draft must not snap to the default value while editing
  expect(getByTestId("committed").textContent).toBe("3-3");
});

test("does not clamp a focused draft below min while the user is still typing", () => {
  vi.useFakeTimers();
  const { getByRole, getByTestId } = render(<MinHarness />);
  const input = getByRole("spinbutton") as HTMLInputElement;

  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: "1" } });
  act(() => {
    vi.advanceTimersByTime(700);
  });

  // the unfinished "1" must keep waiting instead of being rewritten to 100
  expect(input.value).toBe("1");
  expect(getByTestId("min-committed").textContent).toBe("100");

  // continue typing "200" after the pause -> "1200"
  fireEvent.change(input, { target: { value: "1200" } });
  act(() => {
    vi.advanceTimersByTime(700);
  });
  expect(getByTestId("min-committed").textContent).toBe("1200");
});
