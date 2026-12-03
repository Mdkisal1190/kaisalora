"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

const money = (product) => Number(product.price) === 0
  ? "Free"
  : `${product.currency || "USD"} ${product.price}`;

export default function ExploreBrowser({ products }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    const filtered = products.filter((product) =>
      !term || [product.title, product.description]
        .some((value) => String(value || "").toLowerCase().includes(term))
    );
    if (sort === "price-low") filtered.sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "price-high") filtered.sort((a, b) => Number(b.price) - Number(a.price));
    return filtered;
  }, [products, query, sort]);

  return (
    <>
      <section className="explore-toolbar">
        <label className="explore-search">
          <span aria-hidden="true">⌕</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search templates, guides, tools..." aria-label="Search digital products" />
          {query && <button type="button" onClick={() => setQuery("")}>Clear</button>}
        </label>
        <label className="explore-sort">
          <span>Sort by</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort products">
            <option value="newest">Newest</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
        </label>
      </section>

      <div className="explore-results-line">
        <span>{visible.length} {visible.length === 1 ? "product" : "products"} available</span>
        {query && <span>Results for “{query}”</span>}
      </div>

      {visible.length ? (
        <section className="product-grid explore-product-grid">
          {visible.map((product) => (
            <Link className="product-card explore-product-card" href={`/product/${product.id}`} key={product.id}>
              <div className="product-card-media">
                {product.thumbnail_url
                  ? <img src={product.thumbnail_url} alt={product.title + " cover"} loading="lazy" />
                  : <div className="product-art"><span>K.</span><small>KAISALORA DIGITAL PRODUCT</small></div>}
                <span className="explore-card-tag">DIGITAL DOWNLOAD</span>
              </div>
              <div className="product-card-copy">
                <h2>{product.title}</h2>
                <p>{product.description || "A digital resource from the KAISALORA marketplace."}</p>
                <div className="explore-card-bottom"><strong>{money(product)}</strong><span>View details <b>↗</b></span></div>
              </div>
            </Link>
          ))}
        </section>
      ) : (
        <section className="explore-no-results">
          <div className="explore-no-results-icon">⌕</div>
          <h2>No matching products</h2>
          <p>Try another search term or clear your search to see all products.</p>
          <button type="button" className="primary-button" onClick={() => setQuery("")}>Show all products</button>
        </section>
      )}
    </>
  );
}
