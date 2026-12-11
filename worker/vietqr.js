// VietQR (NAPAS 247, EMVCo merchant-presented QR): builds the text a banking app reads.
// Static data only: a scan fills in account, amount and transfer note; it does NOT confirm the payment.

export const BANKS = {
  970436: 'Vietcombank',
  970415: 'VietinBank',
  970418: 'BIDV',
  970405: 'Agribank',
  970407: 'Techcombank',
  970422: 'MB Bank',
  970416: 'ACB',
  970432: 'VPBank',
  970423: 'TPBank',
  970403: 'Sacombank',
  970441: 'VIB',
  970437: 'HDBank',
  970443: 'SHB',
  970448: 'OCB',
  970426: 'MSB',
  970440: 'SeABank',
  970431: 'Eximbank',
  970449: 'LPBank',
  970428: 'Nam A Bank',
  970409: 'Bac A Bank'
};

const tlv = (id, value) => id + String(value.length).padStart(2, '0') + value;

// CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF), as EMVCo requires for tag 63
export function crc16(s) {
  let crc = 0xffff;
  for (const b of new TextEncoder().encode(s)) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

// Transfer note: banks keep only plain letters/digits reliably.
export const transferNote = (code) => String(code).replace(/[^A-Za-z0-9]/g, '').slice(0, 25);

export function vietqrPayload({ bin, account, amount, note }) {
  const merchant = tlv('00', 'A000000727') + tlv('01', tlv('00', bin) + tlv('01', account)) + tlv('02', 'QRIBFTTA');
  let s =
    tlv('00', '01') +
    tlv('01', amount ? '12' : '11') +
    tlv('38', merchant) +
    tlv('53', '704') +
    (amount ? tlv('54', String(amount)) : '') +
    tlv('58', 'VN') +
    (note ? tlv('62', tlv('08', note)) : '');
  s += '6304';
  return s + crc16(s);
}

export const validBin = (v) => /^\d{6}$/.test(String(v || ''));
export const validAccount = (v) => /^[0-9A-Za-z]{4,19}$/.test(String(v || ''));
