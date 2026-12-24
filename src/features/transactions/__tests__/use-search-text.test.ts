import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSearchText } from "../hooks/use-search-text";

describe("useSearchText", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("commits the text once typing has paused for 300 ms", () => {
    const commit = vi.fn();
    const { result } = renderHook(() => useSearchText("", commit));

    act(() => result.current.setText("Sp"));
    act(() => vi.advanceTimersByTime(299));
    act(() => result.current.setText("Spar"));
    act(() => vi.advanceTimersByTime(299));
    expect(commit).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(commit).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenCalledWith("Spar");
  });

  it("does not commit text that is already in the URL", () => {
    const commit = vi.fn();
    const { result } = renderHook(() => useSearchText("Spar", commit));

    act(() => result.current.setText(" Spar "));
    act(() => vi.advanceTimersByTime(1000));

    expect(commit).not.toHaveBeenCalled();
  });

  it("follows the URL when it changes, for example when filters are cleared", () => {
    const commit = vi.fn();
    const { result, rerender } = renderHook(
      ({ committed }) => useSearchText(committed, commit),
      { initialProps: { committed: "Spar" } },
    );

    rerender({ committed: "" });

    expect(result.current.text).toBe("");
    act(() => vi.advanceTimersByTime(1000));
    expect(commit).not.toHaveBeenCalled();
  });
});
