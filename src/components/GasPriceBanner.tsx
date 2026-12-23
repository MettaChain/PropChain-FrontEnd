
"use client";

import { useEffect, useState } from "react";

import { useGasPrice } from "@/hooks/useGasPrice";
import { useGasPriceStore } from "@/store/gasPriceStore";

export const GasPriceBanner = () => {
  const [mounted, setMounted] = useState(false);

  useGasPrice();

  const gasPrice = useGasPriceStore((state) => state.gasPrice);
  const gasPriceThreshold = useGasPriceStore(
    (state) => state.gasPriceThreshold,
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  const shouldShowWarning =
    mounted &&
    gasPrice !== null &&
    gasPrice > gasPriceThreshold;

  if (!shouldShowWarning) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-yellow-300 bg-yellow-100 p-2 text-center text-yellow-900"
    >
      High gas price warning: The current gas price is {gasPrice} Gwei,
      which is above your threshold of {gasPriceThreshold} Gwei.
    </div>
  );
};
