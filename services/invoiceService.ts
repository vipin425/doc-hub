
import { Purchase, Customer, AppSettings, Prescription } from '../types';

export const printInvoice = (settings: AppSettings, purchase: Purchase, customer?: Customer) => {
  const dateStr = new Date(purchase.date).toLocaleDateString();
  const timeStr = new Date(purchase.date).toLocaleTimeString();
  
  // Calculate specific totals
  const subtotal = purchase.subtotal || purchase.totalAmount;
  const discount = purchase.discount || 0;
  
  const logoHtml = settings.shopLogo 
    ? `<img src="${settings.shopLogo}" alt="Logo" class="logo" />` 
    : '';

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Invoice #${purchase.id.slice(0, 8)}</title>
        <style>
          body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #333; max-width: 800px; margin: 0 auto; }
          .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #eee; padding-bottom: 20px; }
          .logo { max-height: 80px; margin-bottom: 10px; }
          .shop-name { font-size: 28px; font-weight: bold; margin: 0; color: #222; text-transform: uppercase; letter-spacing: 1px; }
          .shop-info { font-size: 14px; color: #666; margin-top: 5px; line-height: 1.4; }
          
          .invoice-title { text-align: right; font-size: 24px; font-weight: bold; color: #444; margin-top: 20px; }
          .meta-box { display: flex; justify-content: space-between; margin-bottom: 30px; margin-top: 10px; }
          .bill-to { flex: 1; }
          .invoice-details { flex: 1; text-align: right; }
          .label { font-size: 12px; font-weight: bold; color: #888; text-transform: uppercase; margin-bottom: 4px; }
          .value { font-size: 14px; font-weight: 500; }

          table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          th { background-color: #f8f9fa; border-bottom: 2px solid #ddd; padding: 12px; text-align: left; font-size: 12px; font-weight: bold; uppercase; color: #555; }
          td { border-bottom: 1px solid #eee; padding: 12px; font-size: 14px; }
          .text-right { text-align: right; }
          
          .summary-section { display: flex; justify-content: flex-end; }
          .summary-table { width: 250px; }
          .summary-row { display: flex; justify-content: space-between; padding: 5px 0; }
          .summary-label { font-size: 14px; color: #666; }
          .summary-value { font-size: 14px; font-weight: bold; }
          .total-row { border-top: 2px solid #333; margin-top: 5px; padding-top: 10px; }
          .total-label { font-size: 16px; font-weight: bold; }
          .total-value { font-size: 20px; font-weight: bold; color: #000; }

          .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #999; border-top: 1px solid #eee; padding-top: 20px; }
          
          @media print {
            body { padding: 0; }
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          ${logoHtml}
          <div class="shop-name">${settings.shopName}</div>
          <div class="shop-info">
            ${settings.shopAddress ? `<div>${settings.shopAddress}</div>` : ''}
            ${settings.shopPhone ? `<div>Tel: ${settings.shopPhone}</div>` : ''}
            ${settings.taxNumber ? `<div>Tax ID / GST: ${settings.taxNumber}</div>` : ''}
          </div>
        </div>

        <div class="meta-box">
          <div class="bill-to">
            <div class="label">Bill To:</div>
            <div class="value" style="font-size: 16px; font-weight: bold;">${customer?.name || 'Walk-in Customer'}</div>
            ${customer?.phoneNumber ? `<div class="value">${customer.phoneNumber}</div>` : ''}
          </div>
          <div class="invoice-details">
            <div class="label">Invoice No</div>
            <div class="value">#${purchase.id.slice(0, 8).toUpperCase()}</div>
            <div class="label" style="margin-top: 10px;">Date</div>
            <div class="value">${dateStr} ${timeStr}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 50%;">Item</th>
              <th class="text-right">Price</th>
              <th class="text-right">Qty</th>
              <th class="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            ${purchase.items.map(item => `
              <tr>
                <td>${item.name}</td>
                <td class="text-right">${settings.currencySymbol}${item.price.toFixed(2)}</td>
                <td class="text-right">${item.quantity}</td>
                <td class="text-right">${settings.currencySymbol}${(item.price * item.quantity).toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="summary-section">
          <div class="summary-table">
            <div class="summary-row">
              <span class="summary-label">Subtotal</span>
              <span class="summary-value">${settings.currencySymbol}${subtotal.toFixed(2)}</span>
            </div>
            ${discount > 0 ? `
              <div class="summary-row" style="color: #dc2626;">
                <span class="summary-label">Discount ${purchase.discountType === 'percent' ? '(%)' : ''}</span>
                <span class="summary-value">-${settings.currencySymbol}${discount.toFixed(2)}</span>
              </div>
            ` : ''}
            <div class="summary-row total-row">
              <span class="total-label">Total</span>
              <span class="total-value">${settings.currencySymbol}${purchase.totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div class="footer">
          <p>${settings.invoiceFooter || 'Thank you for your business!'}</p>
          <p style="font-size: 10px; margin-top: 5px;">Generated by Smart Retail Companion</p>
        </div>

        <script>
          window.onload = function() {
            window.print();
          }
        </script>
      </body>
    </html>
  `;

  // Open a new window for printing
  const win = window.open('', '_blank', 'width=900,height=800');
  if (win) {
    win.document.write(html);
    win.document.close();
  } else {
    alert("Popup blocked. Please allow popups to print invoices.");
  }
};

export const printDietPlan = (settings: AppSettings, customer: Customer, planContent: string) => {
  const dateStr = new Date().toLocaleDateString();
  const logoHtml = settings.shopLogo 
    ? `<img src="${settings.shopLogo}" alt="Logo" class="logo" />` 
    : '';

  // Basic markdown parsing to make the output look good
  const formattedContent = planContent
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Bold
    .replace(/^### (.*$)/gm, '<h3>$1</h3>') // Headers
    .replace(/^## (.*$)/gm, '<h2>$1</h2>') 
    .replace(/^- (.*$)/gm, '<li>$1</li>') // List items (simple)
    .replace(/\n/g, '<br/>');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Diet Plan - ${customer.name}</title>
        <style>
          body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #333; max-width: 800px; margin: 0 auto; line-height: 1.6; }
          .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #eee; padding-bottom: 20px; }
          .logo { max-height: 80px; margin-bottom: 10px; }
          .shop-name { font-size: 28px; font-weight: bold; margin: 0; color: #222; text-transform: uppercase; letter-spacing: 1px; }
          .shop-info { font-size: 14px; color: #666; margin-top: 5px; line-height: 1.4; }
          
          .meta-box { margin-bottom: 30px; padding: 15px; background: #f9f9f9; border-radius: 8px; border: 1px solid #eee; }
          .meta-title { font-weight: bold; font-size: 18px; margin-bottom: 5px; color: #0d9488; }
          .meta-text { font-size: 14px; color: #555; }

          .content { font-size: 14px; }
          strong { color: #000; }
          h3 { color: #0f766e; border-bottom: 1px solid #eee; padding-bottom: 5px; margin-top: 25px; }
          h2 { color: #115e59; margin-top: 30px; }
          li { margin-bottom: 5px; }

          @media print {
            body { padding: 0; }
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          ${logoHtml}
          <div class="shop-name">${settings.shopName}</div>
          <div class="shop-info">
            ${settings.shopAddress ? `<div>${settings.shopAddress}</div>` : ''}
            ${settings.shopPhone ? `<div>Tel: ${settings.shopPhone}</div>` : ''}
          </div>
        </div>

        <div class="meta-box">
          <div class="meta-title">Personalized Diet Plan</div>
          <div class="meta-text">
            <strong>Patient:</strong> ${customer.name} | <strong>Date:</strong> ${dateStr}<br/>
            ${customer.age ? `<strong>Age:</strong> ${customer.age}` : ''} ${customer.gender ? `| <strong>Gender:</strong> ${customer.gender}` : ''}
          </div>
        </div>

        <div class="content">
          ${formattedContent}
        </div>

        <script>
          window.onload = function() {
            window.print();
          }
        </script>
      </body>
    </html>
  `;

  const win = window.open('', '_blank', 'width=900,height=800');
  if (win) {
    win.document.write(html);
    win.document.close();
  } else {
    alert("Popup blocked. Please allow popups to print.");
  }
};

export const printPrescription = (settings: AppSettings, customer: Customer, prescription: Prescription) => {
    const dateStr = new Date(prescription.date).toLocaleDateString();
    const logoHtml = settings.shopLogo 
      ? `<img src="${settings.shopLogo}" alt="Logo" class="logo" />` 
      : '';
  
    // Simple formatting for medicines (Markdown -> HTML)
    const formattedMeds = prescription.medicines
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/^- (.*$)/gm, '<li>$1</li>')
      .replace(/\n/g, '<br/>');
  
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Prescription - ${customer.name}</title>
          <style>
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #333; max-width: 800px; margin: 0 auto; line-height: 1.6; }
            .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #0d9488; padding-bottom: 20px; }
            .logo { max-height: 80px; margin-bottom: 10px; }
            .shop-name { font-size: 28px; font-weight: bold; color: #0d9488; margin: 0; }
            .shop-info { font-size: 14px; color: #555; }
            
            .meta-box { display: flex; justify-content: space-between; margin-bottom: 30px; border-bottom: 1px dashed #ccc; padding-bottom: 20px; }
            .patient-info strong { font-size: 16px; color: #000; }
            .date-info { text-align: right; }
  
            .rx-symbol { font-size: 40px; font-family: serif; font-weight: bold; color: #0d9488; margin-bottom: 10px; display:block; }
            .content { font-size: 15px; margin-bottom: 40px; min-height: 300px; }
            li { margin-bottom: 10px; }
            strong { color: #000; }
  
            .footer { margin-top: 50px; border-top: 2px solid #0d9488; padding-top: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
            .sign-box { text-align: right; }
            .sign-line { width: 200px; border-top: 1px solid #000; margin-bottom: 5px; display: inline-block; }
  
            @media print {
              body { padding: 0; }
              button { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            ${logoHtml}
            <div class="shop-name">${settings.shopName}</div>
            <div class="shop-info">
              ${settings.businessType ? `<div>${settings.businessType}</div>` : ''}
              ${settings.shopAddress ? `<div>${settings.shopAddress}</div>` : ''}
              ${settings.shopPhone ? `<div>Tel: ${settings.shopPhone}</div>` : ''}
            </div>
          </div>
  
          <div class="meta-box">
            <div class="patient-info">
              <div>Patient: <strong>${customer.name}</strong></div>
              <div>Age/Sex: ${customer.age || '--'} / ${customer.gender || '--'}</div>
              <div>Mobile: ${customer.phoneNumber}</div>
            </div>
            <div class="date-info">
              <div>Date: <strong>${dateStr}</strong></div>
              <div>ID: #${prescription.id.slice(0,6)}</div>
            </div>
          </div>
  
          <span class="rx-symbol">℞</span>
          
          <div class="content">
            ${formattedMeds}
            ${prescription.notes ? `<p style="margin-top: 20px; font-style: italic; color: #666;">Note: ${prescription.notes}</p>` : ''}
          </div>
  
          <div class="footer">
            <div style="font-size: 12px; color: #777;">
                Bring this prescription for your next visit.<br/>
                Get well soon!
            </div>
            <div class="sign-box">
               <div class="sign-line"></div>
               <div>Doctor's Signature</div>
            </div>
          </div>
  
          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `;
  
    const win = window.open('', '_blank', 'width=900,height=800');
    if (win) {
      win.document.write(html);
      win.document.close();
    } else {
      alert("Popup blocked. Please allow popups to print.");
    }
  };
