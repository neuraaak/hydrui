import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { client, useApiStore } from "@/store/apiStore";

import SetupScreen from "./SetupScreen";

const KEY = "0123456789abcdef".repeat(4);
const ACCESS = { permits_everything: false, basic_permissions: [2, 3] };

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

async function connect(address: string) {
  fireEvent.change(screen.getByLabelText("Client API address"), {
    target: { value: address },
  });
  click("Connect");
  await advance(1000);
}

describe("SetupScreen", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useApiStore.setState(useApiStore.getInitialState());
    vi.spyOn(client, "getLibraryStats").mockResolvedValue({
      num_inbox: 5,
      num_archive: 37,
    });
    vi.spyOn(client, "searchFiles").mockRejectedValue(new Error("no files"));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.location.hash = "";
  });

  it("waits for the approval of the key it asked for", async () => {
    vi.spyOn(client, "isReachable").mockResolvedValue(true);
    vi.spyOn(client, "requestAccessKey").mockResolvedValue(KEY);
    const getInfo = vi
      .spyOn(client, "getAccessKeyInfo")
      .mockResolvedValue(null);
    render(<SetupScreen />);

    await connect("192.168.1.20:45869/");
    click("Request access");
    await advance(5000);
    expect(screen.getByText("Approve “Tucana” in hydrus")).toBeTruthy();
    expect(useApiStore.getState().apiKey).toBe("");

    getInfo.mockResolvedValue(ACCESS);
    await advance(2000);
    expect(screen.getByText("42 files, 5 of them in the inbox.")).toBeTruthy();
    expect(screen.getAllByLabelText("Allowed:")).toHaveLength(2);
    expect(useApiStore.getState()).toMatchObject({
      apiKey: KEY,
      baseUrl: "http://192.168.1.20:45869",
      isAuthenticated: false,
    });

    click("Open my library");
    expect(useApiStore.getState().isAuthenticated).toBe(true);
  });

  it("says that hydrus does not wait for a request", async () => {
    vi.spyOn(client, "isReachable").mockResolvedValue(true);
    vi.spyOn(client, "requestAccessKey").mockResolvedValue(null);
    render(<SetupScreen />);

    await connect("http://localhost:45869");
    click("Request access");
    await advance(0);
    expect(screen.getByRole("alert").textContent).toContain("from api request");
  });

  it("checks a pasted key", async () => {
    vi.spyOn(client, "isReachable").mockResolvedValue(true);
    const getInfo = vi
      .spyOn(client, "getAccessKeyInfo")
      .mockResolvedValue(null);
    render(<SetupScreen />);

    await connect("http://localhost:45869");
    click("Paste a key");
    const field = screen.getByLabelText("Access key");
    fireEvent.change(field, { target: { value: "abc" } });
    click("Check the key");
    expect(getInfo).not.toHaveBeenCalled();

    fireEvent.change(field, { target: { value: ` ${KEY} ` } });
    click("Check the key");
    await advance(0);
    expect(screen.getByText("hydrus does not accept this key.")).toBeTruthy();

    getInfo.mockResolvedValue(ACCESS);
    click("Check the key");
    await advance(0);
    expect(useApiStore.getState().apiKey).toBe(KEY);
  });

  it("helps when the address does not answer", async () => {
    vi.spyOn(client, "isReachable").mockResolvedValue(false);
    render(<SetupScreen />);

    await connect("http://localhost:45869");
    expect(screen.getByText("No answer from this address")).toBeTruthy();
    click("Switch to https");
    expect(screen.getByDisplayValue("https://localhost:45869")).toBeTruthy();
    expect(screen.queryByText("No answer from this address")).toBeNull();
  });

  it("signs in with the address and key of a link", async () => {
    vi.spyOn(client, "verifyAccessKey").mockResolvedValue(true);
    window.location.hash = `baseUrl=http://localhost:1234/&apiKey=${KEY}`;
    render(<SetupScreen />);
    await advance(0);
    expect(window.location.hash).toBe("");
    expect(useApiStore.getState()).toMatchObject({
      apiKey: KEY,
      baseUrl: "http://localhost:1234",
      isAuthenticated: true,
    });
  });
});
