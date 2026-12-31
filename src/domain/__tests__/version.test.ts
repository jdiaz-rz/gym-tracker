const { withNextVersion, versionCode } = jest.requireActual('../../../scripts/version');

test('sube solo el último número y no toca nada más de app.json', () => {
  const text = '{\n  "expo": {\n    "version": "1.0.9",\n    "ios": { "deploymentTarget": "16.4" }\n  }\n}\n';
  expect(withNextVersion(text)).toEqual({ version: '1.0.10', text: text.replace('1.0.9', '1.0.10') });
  expect(() => withNextVersion('{}')).toThrow();
});

test('el número de Android siempre crece', () => {
  const codes = ['1.0.0', '1.0.1', '1.0.99', '1.1.0', '2.0.0'].map(versionCode);
  expect(codes).toEqual([10000, 10001, 10099, 10100, 20000]);
  expect(() => versionCode('1.0.100')).toThrow();
});
