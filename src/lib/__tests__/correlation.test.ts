import { describeCorrelation } from '../correlation';

describe('describeCorrelation', () => {
  it('claims no tendency when the correlation is weak', () => {
    expect(describeCorrelation({ strength: 'weak', direction: 'positive' }, 'up', 'down')).toEqual({
      title: 'Weak or no correlation',
      text: 'No clear relationship in this period',
    });
  });

  it.each([
    ['positive', 'up'],
    ['negative', 'down'],
  ])('describes a %s correlation', (direction, text) => {
    expect(describeCorrelation({ strength: 'moderate', direction }, 'up', 'down')).toEqual({
      title: `Moderate ${direction} correlation`,
      text,
    });
  });
});
