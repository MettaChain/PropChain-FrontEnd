import React from "react";
import { render, screen } from "@testing-library/react";
import {
  describeTransactionIntent,
  TransactionIntentSummary,
} from "@/components/security/TransactionIntentSummary";

const recipient = "0x1234567890123456789012345678901234567890";

describe("TransactionIntentSummary", () => {
  it("describes a plain ETH transfer in plain language", () => {
    render(
      <TransactionIntentSummary
        to={recipient}
        value="1000000000000000000"
        chainId={1}
        action="Send"
      />,
    );

    expect(screen.getByRole("heading", { name: "Transaction intent" })).toBeInTheDocument();
    expect(
      screen.getByText("Send transfer of 1 ETH to 0x1234...7890 on chain 1"),
    ).toBeInTheDocument();
    expect(screen.getByText("1 ETH")).toBeInTheDocument();
  });

  it("calls out contract interactions instead of a simple transfer", () => {
    const description = describeTransactionIntent({
      to: recipient,
      value: "0",
      data: "0xdeadbeef",
      chainId: 137,
      action: "Sign",
    });

    expect(description).toBe(
      "Sign contract interaction with 0x1234...7890 on chain 137",
    );
  });

  it("renders safely for a missing recipient", () => {
    render(<TransactionIntentSummary to="" value="0" />);

    expect(screen.getByText(/unknown recipient/)).toBeInTheDocument();
    expect(screen.getAllByText(/0 ETH/).length).toBeGreaterThan(0);
  });
});
