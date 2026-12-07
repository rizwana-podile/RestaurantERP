const calcOrderTotal = ({ items = [], discountType = 'Percentage', discountValue = 0, taxPercentage = 5 } = {}) => {
  const safeItems = Array.isArray(items) ? items : [];
  const subtotal = safeItems.reduce((acc, item) => {
    const rawPrice = Number(item?.price);
    const itemPrice = Number.isFinite(rawPrice) ? Math.max(0, rawPrice) : 0;
    const rawQty = item?.quantity === undefined ? 1 : Number(item.quantity);
    const itemQty = Number.isFinite(rawQty) ? Math.max(0, rawQty) : 0;
    return acc + (itemPrice * itemQty);
  }, 0);

  const rawDiscount = Number(discountValue);
  const safeDiscount = Number.isFinite(rawDiscount) ? Math.max(0, rawDiscount) : 0;

  let discountAmount = 0;
  if (discountType === 'Percentage') {
    discountAmount = (subtotal * Math.min(safeDiscount, 100)) / 100;
  } else {
    discountAmount = Math.min(safeDiscount, subtotal);
  }

  const taxableAmount = Math.max(subtotal - discountAmount, 0);
  const rawTax = Number(taxPercentage);
  const safeTaxRate = Number.isFinite(rawTax) ? Math.min(Math.max(rawTax, 0), 100) : 0;
  const taxAmount = (taxableAmount * safeTaxRate) / 100;
  const grandTotal = Math.round((taxableAmount + taxAmount) * 100) / 100;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discountAmount: Math.round(discountAmount * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
    grandTotal
  };
};

module.exports = { calcOrderTotal };