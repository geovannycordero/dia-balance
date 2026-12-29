type Correlation = { strength: string; direction: string };

/** Only states a tendency when the correlation is at least moderate (|r| ≥ 0.4). */
export function describeCorrelation(
  { strength, direction }: Correlation,
  positive: string,
  negative: string,
): { title: string; text: string } {
  if (strength === 'weak') {
    return { title: 'Weak or no correlation', text: 'No clear relationship in this period' };
  }
  return {
    title: `${strength.charAt(0).toUpperCase()}${strength.slice(1)} ${direction} correlation`,
    text: direction === 'positive' ? positive : negative,
  };
}
