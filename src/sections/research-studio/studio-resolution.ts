export function studioPixelRatio(width: number, height: number, deviceRatio: number, desktop: boolean, focused: boolean, constrained: boolean) {
  const budget = desktop
    ? (constrained ? 1_020_000 : focused ? 1_790_000 : 1_070_000)
    : (constrained ? 330_000 : focused ? 580_000 : 410_000);
  const limit = constrained ? 1.42 : focused ? 1.8 : desktop ? 1.45 : 1.64;
  const target = focused && !constrained ? Math.max(deviceRatio, desktop ? 1.2 : 1.1) : deviceRatio;
  return Math.min(target, limit, Math.sqrt(budget / (width * height)));
}
