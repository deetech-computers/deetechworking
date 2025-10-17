// pages/Compare.js
import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, X, Download, Share2 } from 'lucide-react';
import { useComparison } from '../contexts/ComparisonContext';

const Compare = () => {
  const { comparisonItems, removeFromComparison, clearComparison } = useComparison();
  const navigate = useNavigate();
  const [activeSpecs, setActiveSpecs] = useState('all');

  // Parse specifications into key-value pairs
  const parsedSpecifications = useMemo(() => {
    if (comparisonItems.length !== 2) return {};

    const allSpecs = new Set();
    const specsMap = {};

    comparisonItems.forEach(product => {
      const specs = {};
      
      if (product.specifications) {
        try {
          // Try to parse as JSON first
          const parsed = JSON.parse(product.specifications);
          if (typeof parsed === 'object') {
            Object.entries(parsed).forEach(([key, value]) => {
              const cleanKey = key.trim().replace(/[:：]$/, '');
              specs[cleanKey] = String(value).trim();
              allSpecs.add(cleanKey);
            });
          }
        } catch {
          // Fallback: parse as comma-separated or line-separated
          const specLines = product.specifications.split(/[\n,]/);
          specLines.forEach(line => {
            const [key, ...valueParts] = line.split(/[:：]/);
            if (key && valueParts.length > 0) {
              const cleanKey = key.trim();
              const cleanValue = valueParts.join(':').trim();
              if (cleanKey && cleanValue) {
                specs[cleanKey] = cleanValue;
                allSpecs.add(cleanKey);
              }
            }
          });
        }
      }

      // Add basic product info as specifications
      const basicSpecs = {
        'Price': `GH₵ ${parseFloat(product.price).toLocaleString()}`,
        'Category': product.category,
        'Stock': product.stock_quantity > 0 ? `In Stock (${product.stock_quantity})` : 'Out of Stock',
        'Views': product.view_count || 0,
        'Sales': product.sales_count || 0
      };

      Object.entries(basicSpecs).forEach(([key, value]) => {
        specs[key] = value;
        allSpecs.add(key);
      });

      specsMap[product.id] = specs;
    });

    return {
      allSpecs: Array.from(allSpecs),
      specsMap
    };
  }, [comparisonItems]);

  const getDifferenceClass = (spec, product1, product2) => {
    const val1 = parsedSpecifications.specsMap[product1.id]?.[spec] || 'N/A';
    const val2 = parsedSpecifications.specsMap[product2.id]?.[spec] || 'N/A';
    
    if (val1 === val2) return 'comparison-scope__same';
    if (val1 === 'N/A' || val2 === 'N/A') return 'comparison-scope__missing';
    return 'comparison-scope__different';
  };

  const exportComparison = () => {
    const comparisonData = {
      products: comparisonItems.map(product => ({
        name: product.name,
        price: product.price,
        category: product.category,
        specifications: parsedSpecifications.specsMap[product.id]
      })),
      comparedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(comparisonData, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `product-comparison-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const shareComparison = async () => {
    const productNames = comparisonItems.map(p => p.name).join(' vs ');
    const text = `Compare ${productNames} on DEETECH COMPUTERS\n\n${window.location.href}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Product Comparison - DEETECH COMPUTERS',
          text: text,
          url: window.location.href,
        });
      } catch (error) {
        if (error.name !== 'AbortError') {
          await navigator.clipboard.writeText(text);
          alert('Comparison link copied to clipboard!');
        }
      }
    } else {
      await navigator.clipboard.writeText(text);
      alert('Comparison link copied to clipboard!');
    }
  };

  if (comparisonItems.length !== 2) {
    return (
      <div className="container">
        <div className="comparison-scope__empty">
          <div className="comparison-scope__empty-content">
            <h2>Comparison Unavailable</h2>
            <p>
              {comparisonItems.length === 0 
                ? 'No products selected for comparison.' 
                : 'Please select exactly 2 products to compare.'}
            </p>
            <div className="comparison-scope__empty-actions">
              <Link to="/products" className="btn btn-primary">
                Browse Products
              </Link>
              <button onClick={() => navigate(-1)} className="btn btn-secondary">
                Go Back
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const [product1, product2] = comparisonItems;

  return (
    <div className="container">
      <div className="comparison-scope">
        {/* Header */}
        <div className="comparison-scope__header-main">
          <div className="comparison-scope__nav">
            <button onClick={() => navigate(-1)} className="comparison-scope__back-btn">
              <ArrowLeft size={20} />
              Back
            </button>
            <h1>Product Comparison</h1>
          </div>
          
          <div className="comparison-scope__actions-main">
            <button onClick={exportComparison} className="btn btn-secondary">
              <Download size={16} />
              Export
            </button>
            <button onClick={shareComparison} className="btn btn-secondary">
              <Share2 size={16} />
              Share
            </button>
            <button onClick={clearComparison} className="btn btn-secondary">
              <X size={16} />
              Clear
            </button>
          </div>
        </div>

        {/* Products Header */}
        <div className="comparison-scope__products-header">
          <div className="comparison-scope__spec-column comparison-scope__header-column">
            <h3>Specifications</h3>
          </div>
          
          {comparisonItems.map((product, index) => (
            <div key={product.id} className="comparison-scope__product-column">
              <div className="comparison-scope__product-card">
                <button
                  className="comparison-scope__remove-from-comparison"
                  onClick={() => removeFromComparison(product.id)}
                  title="Remove from comparison"
                >
                  <X size={16} />
                </button>
                
                <div className="comparison-scope__product-image">
                  <img 
                    src={product.image_url || '/api/placeholder/200/150'} 
                    alt={product.name}
                  />
                </div>
                
                <h3 className="comparison-scope__product-name">{product.name}</h3>
                <p className="comparison-scope__product-price">
                  GH₵ {parseFloat(product.price).toLocaleString()}
                </p>
                <p className="comparison-scope__product-category">{product.category}</p>
                
                <div className="comparison-scope__product-actions">
                  <Link 
                    to={`/product/${product.id}`}
                    className="btn btn-small"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Specifications Filter */}
        <div className="comparison-scope__specs-filter">
          <button
            className={`comparison-scope__filter-btn ${activeSpecs === 'all' ? 'comparison-scope__filter-btn--active' : ''}`}
            onClick={() => setActiveSpecs('all')}
          >
            All Specifications
          </button>
          <button
            className={`comparison-scope__filter-btn ${activeSpecs === 'different' ? 'comparison-scope__filter-btn--active' : ''}`}
            onClick={() => setActiveSpecs('different')}
          >
            Differences Only
          </button>
        </div>

        {/* Specifications Comparison */}
        <div className="comparison-scope__specs-comparison">
          {parsedSpecifications.allSpecs.map(spec => {
            const diffClass = getDifferenceClass(spec, product1, product2);
            
            if (activeSpecs === 'different' && diffClass === 'comparison-scope__same') {
              return null;
            }

            return (
              <div key={spec} className={`comparison-scope__spec-row ${diffClass}`}>
                <div className="comparison-scope__spec-column">
                  <span className="comparison-scope__spec-name">{spec}</span>
                </div>
                
                {comparisonItems.map(product => (
                  <div key={`${product.id}-${spec}`} className="comparison-scope__product-column">
                    <span className="comparison-scope__spec-value">
                      {parsedSpecifications.specsMap[product.id]?.[spec] || 'N/A'}
                    </span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <div className="comparison-scope__summary">
          <h3>Summary</h3>
          <div className="comparison-scope__summary-cards">
            {comparisonItems.map(product => (
              <div key={product.id} className="comparison-scope__summary-card">
                <h4>{product.name}</h4>
                <p className="comparison-scope__summary-description">
                  {product.short_description || product.description?.substring(0, 150)}...
                </p>
                <div className="comparison-scope__summary-actions">
                  <Link 
                    to={`/product/${product.id}`}
                    className="btn btn-small btn-primary"
                  >
                    View Product
                  </Link>
                  <button 
                    className="btn btn-small btn-secondary"
                    onClick={() => {
                      // Add to cart logic here
                    }}
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Compare;