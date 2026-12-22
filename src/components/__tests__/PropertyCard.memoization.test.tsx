import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { PropertyCard } from "@/components/PropertyCard";
import { useCartStore } from "@/store/cartStore";
import { useCompareStore } from "@/store/compareStore";
import { useFavoritesStore } from "@/store/favoritesStore";
import type { Property } from "@/types/property";

const mediaRenders: Record<string, number> = {};

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
}));

jest.mock("@/components/property/PropertyCardMedia", () => ({
  PropertyCardMedia: ({ alt, children }: { alt: string; children?: React.ReactNode }) => {
    mediaRenders[alt] = (mediaRenders[alt] ?? 0) + 1;
    return <div data-testid={`media-${alt}`}>{children}</div>;
  },
  PROPERTY_CARD_IMAGE_SIZES: "100vw",
}));

jest.mock("@/components/property/ShareButton", () => ({
  ShareButton: () => <button type="button">Share</button>,
}));

jest.mock("@/components/property/CurrencyToggle", () => ({
  CurrencyToggle: ({ ethAmount }: { ethAmount: number }) => <span>{ethAmount} ETH</span>,
}));

jest.mock("lucide-react", () => {
  const stub = () => null;
  return new Proxy({}, { get: () => stub });
});

const makeProperty = (id: string): Property => ({
  id,
  name: `Property ${id}`,
  description: "Test property",
  location: {
    address: "1 Main St",
    city: "Austin",
    state: "TX",
    country: "USA",
    zipCode: "78701",
    coordinates: { lat: 30.27, lng: -97.74 },
  },
  price: { total: 100, perToken: 10, currency: "USD" },
  propertyType: "residential",
  blockchain: "ethereum",
  tokenInfo: {
    totalSupply: 100,
    available: 50,
    sold: 50,
    contractAddress: "0x1234",
    tokenSymbol: "PROP",
  },
  metrics: { roi: 8, annualReturn: 800, transactionVolume: 1000, appreciationRate: 4 },
  details: {
    bedrooms: 2,
    bathrooms: 2,
    squareFeet: 1200,
    yearBuilt: 2020,
    amenities: [],
  },
  images: [`https://example.com/${id}.jpg`],
  listedDate: "2024-01-01",
  status: "active",
  featured: false,
  verified: true,
});

const renderCount = (propertyId: string): number => {
  const key = Object.keys(mediaRenders).find((alt) =>
    alt.startsWith(`Property ${propertyId} -`),
  );
  return key ? (mediaRenders[key] ?? 0) : 0;
};

describe("PropertyCard measured rerenders", () => {
  beforeEach(() => {
    for (const key of Object.keys(mediaRenders)) delete mediaRenders[key];
    useCartStore.setState({ items: [], totalCost: 0, totalGasEstimate: 0, isOpen: false });
    useCompareStore.setState({ selectedIds: [], propertyCache: {}, history: [] });
    useFavoritesStore.setState({ favorites: [] });
  });

  it("only rerenders the card whose favorite state changed", () => {
    const properties = [makeProperty("a"), makeProperty("b"), makeProperty("c")];
    render(
      <>
        {properties.map((property) => (
          <PropertyCard key={property.id} property={property} />
        ))}
      </>,
    );

    expect(Object.keys(mediaRenders)).toHaveLength(3);

    fireEvent.click(screen.getByLabelText("Add Property a to favorites"));

    expect(renderCount("a")).toBe(2);
    expect(renderCount("b")).toBe(1);
    expect(renderCount("c")).toBe(1);
  });

  it("only rerenders the cards affected by a comparison selection", () => {
    const properties = [makeProperty("a"), makeProperty("b"), makeProperty("c")];
    render(
      <>
        {properties.map((property) => (
          <PropertyCard key={property.id} property={property} />
        ))}
      </>,
    );

    fireEvent.click(screen.getAllByLabelText("Add property to comparison")[0]);

    expect(renderCount("a")).toBe(2);
    expect(renderCount("b")).toBe(1);
    expect(renderCount("c")).toBe(1);
  });
});
