import { describe, expect, it } from '@jest/globals';

import { currencyOf, encodeVietQR, parseVietQR, VND, type VietQR } from '@6pm/domain';

import {
  foreignAmountLabel,
  payeeName,
  receiverDetail,
} from './pay-options';

function scan(payload: string): VietQR {
  const result = parseVietQR(payload);
  if (!result.ok) throw new Error(`expected a VietQR, got ${result.reason}`);
  return result;
}

const vcb = scan(
  encodeVietQR({
    bin: '970436',
    account: '0011004821',
    amount: 55_000,
    merchantName: 'BUN CHA CO LAN',
  }),
);

describe('payeeName', () => {
  it('turns a name in capitals into a name', () => {
    expect(payeeName(vcb)).toBe('Bun Cha Co Lan');
    expect(payeeName({ ...vcb, merchantName: 'NGUYỄN VĂN AN' })).toBe('Nguyễn Văn An');
  });

  it('keeps a name the merchant already cased', () => {
    expect(payeeName({ ...vcb, merchantName: 'Bún chả Cô Lan' })).toBe('Bún chả Cô Lan');
  });

  it('names the bank and account tail when the QR has no name', () => {
    expect(payeeName({ ...vcb, merchantName: null })).toBe('Vietcombank •••• 4821');
  });
});

describe('foreignAmountLabel', () => {
  const dong = { home: VND, language: 'en' } as const;

  it('writes a Thai PromptPay amount in baht', () => {
    const failure = parseVietQR(
      '00020101021229370016A0000006770101110113006681234567853037645406120.005802TH6304BC9B',
    );
    expect(failure.ok).toBe(false);
    if (!failure.ok) expect(foreignAmountLabel(failure, dong)).toBe('฿120');
  });

  it('writes it in the phone’s own style away from đồng', () => {
    const failure = { ok: false, reason: 'foreign', currency: '702', amount: '12.5' } as const;
    const us = {
      home: currencyOf('USD'),
      language: 'en',
      phone: { languageTag: 'en-US' },
    } as const;
    expect(foreignAmountLabel(failure, dong)).toBe('S$12,50');
    expect(foreignAmountLabel(failure, us)).toBe('S$12.50');
  });

  it('is null for a foreign QR without an amount', () => {
    expect(foreignAmountLabel({ ok: false, reason: 'foreign', currency: '764' }, dong)).toBeNull();
  });
});

describe('a VNPay shop code', () => {
  // TORO's kiosk, 7.000₫, read off a photo of its screen.
  const kiosk = scan(
    '00020101021226280010A00000077501100313421775520458145303704540470005802VN5904TORO6005HANOI610610000062440114sj8QTFEODMamTl0310KOOTORO2060708KTR0020663040F80',
  );

  it('names the shop, and the scheme with the tail of its id', () => {
    expect(payeeName(kiosk)).toBe('Toro');
    expect(receiverDetail(kiosk)).toBe('VNPay · •••• 1775');
  });

  it('is named by its scheme when the code carries no shop', () => {
    expect(payeeName({ ...kiosk, merchantName: null })).toBe('VNPay •••• 1775');
  });
});
