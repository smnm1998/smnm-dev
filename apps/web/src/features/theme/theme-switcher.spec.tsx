import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "next-themes";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThemeSwitcher } from "./theme-switcher";

const ui = (
  <ThemeProvider attribute="class">
    <ThemeSwitcher />
  </ThemeProvider>
);

// jsdom의 OS 테마는 항상 라이트라서 다크를 흉내
function stubDarkOs() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: true,
    media: query,
    addListener: () => {},
    removeListener: () => {},
  }));
}

const selected = () => screen.getByRole("radio", { checked: true });

describe("ThemeSwitcher", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
    document.documentElement.className = "";
  });

  it("저장된 값이 없으면 시스템 설정을 선택하고 OS 테마를 따른다.", () => {
    stubDarkOs();
    render(ui);

    expect(selected()).toBe(screen.getByRole("radio", { name: "시스템 설정" }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("저장된 값이 있으면 OS 설정보다 먼저 적용한다", () => {
    stubDarkOs();
    localStorage.setItem("theme", "light");
    render(ui);

    expect(selected()).toBe(screen.getByRole("radio", { name: "라이트" }));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("다크를 고르면 화면에 적용하고 값을 저장한다", async () => {
    render(ui);
    await userEvent.click(screen.getByRole("radio", { name: "다크" }));

    expect(selected()).toBe(screen.getByRole("radio", { name: "다크" }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("서버 HTML에서는 아무것도 선택하지 않는다", () => {
    localStorage.setItem("theme", "dark");

    expect(renderToString(ui)).not.toContain("checked=");
  });
});
