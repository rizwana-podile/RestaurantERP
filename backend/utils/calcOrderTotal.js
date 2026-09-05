const calcOrderTotal = ({ items = [], discountType = 'Percentage', discountValue = 0, taxPercentage = 5 }) => {
  const subtotal = items.reduce((acc, item) => {
    const itemPrice = Number(item.price) || 0;
    const itemQty = Number(item.quantity) || 1;
    return acc + (itemPrice * itemQty);
  }, 0);

  let discountAmount = 0;
  if (discountType === 'Percentage') {
    discountAmount = (subtotal * Math.min(Math.max(Number(discountValue) || 0, 0), 100)) / 100;
  } else {
    discountAmount = Math.min(Math.max(Number(discountValue) || 0, 0), subtotal);
  }

  const taxableAmount = Math.max(subtotal - discountAmount, 0);
  const taxAmount = (taxableAmount * (Number(taxPercentage) || 0)) / 100;
  const grandTotal = Math.round((taxableAmount + taxAmount) * 100) / 100;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discountAmount: Math.round(discountAmount * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
    grandTotal
  };
};

module.exports = { calcOrderTotal };