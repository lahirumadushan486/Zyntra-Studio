'use strict';

const COMPANY_WHATSAPP_NUMBER = '94706004033';

function buildCompanyWhatsAppUrl(message = '') {
  const chatUrl = 'https://wa.me/' + COMPANY_WHATSAPP_NUMBER;
  return message ? chatUrl + '?text=' + encodeURIComponent(message) : chatUrl;
}
