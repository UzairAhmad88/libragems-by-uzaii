import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { EnquiryForm } from "./enquiry-form";

describe("<EnquiryForm />", () => {
  const originalFetch = global.fetch;
  let mockGtag: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockGtag = vi.fn();
    window.gtag = mockGtag;
    window.history.pushState({}, "", "/contact");
  });

  afterEach(() => {
    global.fetch = originalFetch;
    delete window.gtag;
    window.history.pushState({}, "", "/");
  });

  it("renders all required form fields", () => {
    render(<EnquiryForm />);

    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Business Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Gemstone of Interest/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Trade Requirements/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/agree to the processing of my business contact data/i)).toBeInTheDocument();
  });

  it("validates empty submission and fires zero lead events when invalid", () => {
    render(<EnquiryForm />);

    const submitButton = screen.getByRole("button", { name: /Submit Trade Inquiry/i });
    fireEvent.click(submitButton);

    expect(screen.getByText(/Please enter your full name/i)).toBeInTheDocument();
    expect(screen.getByText(/Please enter a valid commercial email address/i)).toBeInTheDocument();
    expect(screen.getByText(/Please select a material of interest/i)).toBeInTheDocument();
    expect(mockGtag).not.toHaveBeenCalled();
  });

  it("fires exactly one PII-free generate_lead event ONLY on successful server submission", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, referenceNumber: "ENQ-2026-8801" }),
    } as Response);

    render(
      <EnquiryForm
        availableGemstones={[
          { label: "Rough Hessonite Garnet (LG-HG-001)", value: "LG-HG-001" },
        ]}
      />
    );

    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: "Heinrich Schmidt" },
    });
    fireEvent.change(screen.getByLabelText(/Business Email/i), {
      target: { value: "h.schmidt@gemstones-munich.de" },
    });
    fireEvent.change(screen.getByLabelText(/Gemstone of Interest/i), {
      target: { value: "LG-HG-001" },
    });
    fireEvent.change(screen.getByLabelText(/Trade Requirements/i), {
      target: { value: "Interested in a 1,000g parcel split with 12mm+ average sieve." },
    });
    fireEvent.click(screen.getByLabelText(/agree to the processing of my business contact data/i));

    fireEvent.click(screen.getByRole("button", { name: /Submit Trade Inquiry/i }));

    await waitFor(() => {
      expect(mockGtag).toHaveBeenCalledTimes(1);
    });

    const [cmd, eventName, payload] = mockGtag.mock.calls[0];
    expect(cmd).toBe("event");
    expect(eventName).toBe("generate_lead");
    expect(payload).toEqual({
      event_category: "trade_enquiry",
      inquiry_context: "catalogue_enquiry",
      item_id: "LG-HG-001",
    });

    // Zero PII leaked anywhere in GA4 payload
    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain("Heinrich");
    expect(serialized).not.toContain("h.schmidt");
    expect(serialized).not.toContain("gemstones-munich");
    expect(serialized).not.toContain("12mm+");

    // Confirmation banner shows submitted reference
    expect(await screen.findByText(/Client Validation Complete/i)).toBeInTheDocument();
  });

  it("does NOT fire generate_lead when server rejects submission", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ success: false, error: "Invalid request payload" }),
    } as Response);

    render(
      <EnquiryForm
        availableGemstones={[
          { label: "Rough Hessonite Garnet (LG-HG-001)", value: "LG-HG-001" },
        ]}
      />
    );

    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: "Heinrich Schmidt" },
    });
    fireEvent.change(screen.getByLabelText(/Business Email/i), {
      target: { value: "h.schmidt@gemstones-munich.de" },
    });
    fireEvent.change(screen.getByLabelText(/Gemstone of Interest/i), {
      target: { value: "LG-HG-001" },
    });
    fireEvent.change(screen.getByLabelText(/Trade Requirements/i), {
      target: { value: "Interested in a 1,000g parcel split with 12mm+ average sieve." },
    });
    fireEvent.click(screen.getByLabelText(/agree to the processing of my business contact data/i));

    fireEvent.click(screen.getByRole("button", { name: /Submit Trade Inquiry/i }));

    expect(await screen.findByText(/Invalid request payload/i)).toBeInTheDocument();
    expect(mockGtag).not.toHaveBeenCalled();
  });
});
