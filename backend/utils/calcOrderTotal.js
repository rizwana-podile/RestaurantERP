/**
 * Calculate order subtotal, discount, tax, and grand total with input clamping.
 * Zero-quantity items contribute 0 instead of defaulting to 1, and negative values are clamped to 0.
 */
const calcOrderTotal = ({ items = [], discountType = 'Percentage', discountValue = 0, taxPercentage = 5 } = {}) => {
  const safeItems = Array.isArray(items) ? items : [];
  const subtotal = safeItems.reduce((acc, item) => {
    const rawPrice = Number(item && item.price);
    const rawQty = item && item.quantity !== undefined ? Number(item.quantity) : 1;
    const itemPrice = Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : 0;
    const itemQty = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 0;
    return acc + (itemPrice * itemQty);
  }, 0);

  const safeDiscountValue = Number.isFinite(Number(discountValue)) ? Math.max(Number(discountValue), 0) : 0;
  let discountAmount = 0;
  if (discountType === 'Percentage') {
    discountAmount = (subtotal * Math.min(safeDiscountValue, 100)) / 100;
  } else {
    discountAmount = Math.min(safeDiscountValue, subtotal);
  }

  const safeTaxPct = Number.isFinite(Number(taxPercentage)) ? Math.max(Number(taxPercentage), 0) : 0;
  const taxableAmount = Math.max(subtotal - discountAmount, 0);
  const taxAmount = (taxableAmount * safeTaxPct) / 100;
  const grandTotal = Math.round((taxableAmount + taxAmount) * 100) / 100;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discountAmount: Math.round(discountAmount * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
    grandTotal
  };
};

module.exports = { calcOrderTotal };
