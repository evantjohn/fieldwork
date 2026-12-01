// Original Fieldwork lessons and entirely invented library data. No real members.
// Displayed fixtures and executable setup share the same authored rows.
export const SQL_TABLES=[
 {name:'members',columns:['id','name','town'],definition:'id INTEGER PRIMARY KEY, name TEXT NOT NULL, town TEXT NOT NULL',rows:[
  [1,'Ari','Oakford'],[2,'Bo','Willowby'],[3,'Cam','Oakford']]},
 {name:'books',columns:['id','title','genre','pages','borrower_id'],definition:'id INTEGER PRIMARY KEY, title TEXT NOT NULL, genre TEXT NOT NULL, pages INTEGER NOT NULL, borrower_id INTEGER REFERENCES members(id)',rows:[
  [1,'Small Worlds','Fiction',120,1],[2,'River Maps','Travel',200,null],
  [3,'Quiet Signals','Fiction',180,2],[4,'Garden Notes','Nature',200,1],
  [5,'Far Shores','Travel',240,null],[6,'Night Windows','Fiction',120,null]]}
];
const sqlLiteral=value=>value===null?'NULL':typeof value==='number'?String(value):"'"+value.replaceAll("'","''")+"'";
export const SQL_FIXTURE=SQL_TABLES.map(table=>`CREATE TABLE ${table.name}(${table.definition});
INSERT INTO ${table.name} VALUES${table.rows.map(row=>'('+row.map(sqlLiteral).join(',')+')').join(',')};`).join('\n');
export const STAGES=[
 {id:'queries',title:'Ask a table',tag:'SQL foundations',description:'Choose columns, filter rows and request a deliberate order.',lesson:'SELECT chooses result columns. FROM names the table. WHERE keeps rows that meet a condition. ORDER BY requests an order; without it, row order is unspecified.',goal:'Explain which rows and columns a query returns.',example:"SELECT title, pages FROM books WHERE pages > 150 ORDER BY pages, title;"},
 {id:'summaries',title:'Summarise and notice gaps',tag:'Counts & NULL',description:'Count rows, group values and handle missing values deliberately.',lesson:'COUNT(*) counts rows. GROUP BY builds a summary per group. NULL means missing or unknown: test it with IS NULL, rather than = NULL. COUNT(column) skips NULL values.',goal:'Describe a summary without losing duplicates or missing values.',example:"SELECT genre, COUNT(*) AS book_count FROM books GROUP BY genre;"},
 {id:'relations',title:'Connect two tables',tag:'Relationships',description:'Use a key to connect books with their invented borrowers.',lesson:'JOIN connects rows using a condition. An INNER JOIN keeps matches. LEFT JOIN also keeps unmatched rows on the left, filling missing right-hand values with NULL.',goal:'Explain matching and unmatched rows in a small joined result.',example:"SELECT b.title, m.name FROM books AS b JOIN members AS m ON b.borrower_id = m.id;"}
];
function query(id,stage,title,prompt,solution,columns,rows,{ordered=false,hints=[],explanation='',extraChecks=[]}={}){
 return {id,stage,title,prompt,type:'code',starter:'-- Write one query below.\n',solution,setup:SQL_FIXTURE,checks:[{label:'Return the requested columns and rows',columns,rows,ordered},...extraChecks],hints,explanation:explanation || 'Compare the returned columns and rows with the question. Explain why every row belongs in the result.',project:stage==='relations'};
}
export const TASKS=[
 query('sql-select','queries','Choose two columns','Return title and genre for every book. Keep repeated genres; no particular row order is required.',
  'SELECT title, genre FROM books;', ['title','genre'],[['Small Worlds','Fiction'],['River Maps','Travel'],['Quiet Signals','Fiction'],['Garden Notes','Nature'],['Far Shores','Travel'],['Night Windows','Fiction']],
  {hints:['SELECT names the columns, separated by commas.','The table is called books.'],explanation:'Selecting columns does not remove repeated values. The result still has one row per book.'}),
 query('sql-where','queries','Keep longer books','Return title and pages for books with more than 180 pages. A book with exactly 180 pages should be excluded. No particular order is required.',
  'SELECT title, pages FROM books WHERE pages > 180;', ['title','pages'],[['River Maps',200],['Garden Notes',200],['Far Shores',240]],
  {hints:['WHERE controls which rows stay.','More than means >, so 180 itself is excluded.'],explanation:'WHERE keeps only rows for which the condition is true. Using > 180 excludes the book with exactly 180 pages.'}),
 query('sql-order','queries','Make the order explicit','Return title and pages for every book, sorted by pages from largest to smallest. Break page-count ties by title in alphabetical order.',
  'SELECT title, pages FROM books ORDER BY pages DESC, title ASC;', ['title','pages'],[['Far Shores',240],['Garden Notes',200],['River Maps',200],['Quiet Signals',180],['Night Windows',120],['Small Worlds',120]],
  {ordered:true,hints:['ORDER BY can name more than one column.','Use DESC for the page count, then title ASC for ties.'],explanation:'The second sort key makes tied page counts predictable. This question checks row order deliberately.'}),
 query('sql-count','summaries','Count the books','Return one row with the total number of books in a column named book_count.',
  'SELECT COUNT(*) AS book_count FROM books;', ['book_count'],[[6]],
  {hints:['COUNT(*) counts rows, including rows containing NULL.','Give the result its requested name with AS.'],explanation:'COUNT(*) counts all six book rows, including those with a missing borrower. AS names the result column book_count.'}),
 query('sql-group','summaries','Count each genre','Return genre and book_count, with one row per genre. No particular row order is required.',
  'SELECT genre, COUNT(*) AS book_count FROM books GROUP BY genre;', ['genre','book_count'],[['Fiction',3],['Travel',2],['Nature',1]],
  {hints:['Group rows by genre before counting each group.','Use COUNT(*) AS book_count.'],explanation:'GROUP BY forms three groups. Fiction has three books, Travel has two, and Nature has one.'}),
 query('sql-null','summaries','Find books without a borrower','Return title for books whose borrower_id is missing. No particular order is required.',
  'SELECT title FROM books WHERE borrower_id IS NULL;', ['title'],[['River Maps'],['Far Shores'],['Night Windows']],
  {hints:['NULL is not an ordinary value to compare with =.','Use WHERE borrower_id IS NULL.'],explanation:'IS NULL tests for a missing value. Comparing a value with = NULL does not produce a true condition.'}),
 query('sql-join','relations','Name the borrowers','Return title and borrower for books that have a matching member. Name the member column borrower. No particular row order is required; keep Ari’s two rows.',
  'SELECT b.title, m.name AS borrower FROM books AS b JOIN members AS m ON b.borrower_id = m.id;', ['title','borrower'],[['Small Worlds','Ari'],['Quiet Signals','Bo'],['Garden Notes','Ari']],
  {hints:['Connect books.borrower_id to members.id.','Use m.name AS borrower; one member can match several books.'],explanation:'The join returns one row per matched book. Ari appears twice because two books refer to that member.'}),
 query('sql-available-join','relations','Keep books with no member','Return title and borrower for every book, including books with no matching member. Name the member column borrower and keep missing borrowers as NULL. No particular order is required.',
  'SELECT b.title, m.name AS borrower FROM books AS b LEFT JOIN members AS m ON b.borrower_id = m.id;', ['title','borrower'],[['Small Worlds','Ari'],['River Maps',null],['Quiet Signals','Bo'],['Garden Notes','Ari'],['Far Shores',null],['Night Windows',null]],
  {hints:['Put books on the left of LEFT JOIN so every book stays.','Unmatched member names will already be NULL; do not replace them with text.'],explanation:'LEFT JOIN keeps the unborrowed books. SQL NULL is different from the string "NULL" or an empty string.'}),
 query('sql-left-join','relations','Keep members with no books','Return member and book_count for every member, including members with no borrowed books. No particular row order is required.',
  'SELECT m.name AS member, COUNT(b.id) AS book_count FROM members AS m LEFT JOIN books AS b ON b.borrower_id = m.id GROUP BY m.id, m.name;', ['member','book_count'],[['Ari',2],['Bo',1],['Cam',0]],
  {hints:['Start from members and use LEFT JOIN to retain Cam.','COUNT(b.id) skips the missing book ID; COUNT(*) would count the unmatched row.'],explanation:'LEFT JOIN keeps Cam. COUNT(b.id) counts real matching books and gives zero for an unmatched member.'})
];
export const DIAGNOSTIC=['sql-select','sql-where','sql-null','sql-join'];
