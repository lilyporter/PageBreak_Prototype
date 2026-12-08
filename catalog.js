// Demo page counts represent particular editions.
const catalog = [
  ['jane', 'Jane Eyre', 'Charlotte Brontë', 532, 'Classics', 'terracotta', 64],
  ['wuthering', 'Wuthering Heights', 'Emily Brontë', 416, 'Classics', 'green', 212],
  ['monte', 'The Count of Monte Cristo', 'Alexandre Dumas', 1276, 'Adventure', 'gold', 1276],
  ['crime', 'Crime and Punishment', 'Fyodor Dostoevsky', 671, 'Classics', 'wine', 671],
  ['dorian', 'The Picture of Dorian Gray', 'Oscar Wilde', 254, 'Gothic', 'blue', 254],
  ['little', 'Little Women', 'Louisa May Alcott', 449, 'Classics', 'green', 449],
  ['gatsby', 'The Great Gatsby', 'F. Scott Fitzgerald', 180, 'Classics', 'gold', 0],
  ['pride', 'Pride and Prejudice', 'Jane Austen', 279, 'Romance', 'wine'],
  ['garden', 'The Secret Garden', 'Frances Hodgson Burnett', 331, 'Classics', 'green'],
  ['frank', 'Frankenstein', 'Mary Shelley', 280, 'Gothic', 'blue'],
  ['anne', 'Anne of Green Gables', 'L. M. Montgomery', 320, 'Classics', 'terracotta'],
  ['persuasion', 'Persuasion', 'Jane Austen', 249, 'Romance', 'gold'],
  ['northanger', 'Northanger Abbey', 'Jane Austen', 236, 'Gothic', 'wine'],
  ['moby', 'Moby-Dick', 'Herman Melville', 635, 'Adventure', 'blue'],
  ['room', 'A Room of One’s Own', 'Virginia Woolf', 112, 'Essays', 'green'],
  ['rebecca', 'Rebecca', 'Daphne du Maurier', 449, 'Gothic', 'terracotta']
].map(([id, title, author, total, genre, palette, startingPage]) =>
  ({ id, title, author, total, genre, palette, startingPage }));
