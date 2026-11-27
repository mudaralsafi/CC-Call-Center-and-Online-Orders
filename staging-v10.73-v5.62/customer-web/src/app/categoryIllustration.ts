const illustrations: [RegExp, string][] = [
  [/rizo|ريزو/i, '00-rizo'],
  [/kentucky|fried chicken|كنتاكي|كنتاكى|الدجاج المقلي/i, '01-kentucky'],
  [/sandwich|ساندوي|سندوي|ساندوتش/i, '02-sandwiches'],
  [/burger|بركر|برغر|برجر/i, '03-burger'],
  [/shawarma|شاورما/i, '04-shawarma'],
  [/escalop|اسكالوب|إسكالوب|أسكالوب/i, '05-escalope'],
  [/italian|pasta|pizza|ايطالي|إيطالي|بيتزا|لازانيا/i, '06-italian'],
  [/hot.?dog|هوت\s*دو[غكجگ]/i, '07-hotdog'],
  [/platter|وجبات|أطباق|اطباق/i, '08-platters'],
  [/mezze|appeti[sz]er|مقبلات/i, '09-appetizers'],
  [/kids|أطفال|اطفال/i, '10-kids'],
  [/sides|extra|إضافات|اضافات/i, '11-extras'],
  [/drink|beverage|مشروبات|عصائر/i, '12-drinks'],
];

export function categoryIllustration(label: string) {
  const icon = illustrations.find(([pattern]) => pattern.test(label))?.[1] ?? '08-platters';
  return `/menu-style/${icon}.svg`;
}
