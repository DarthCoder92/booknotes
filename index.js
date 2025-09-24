import express from 'express';
import bodyParser from 'body-parser';
import pg from 'pg';
import axios from 'axios';

const app = express();
const port = 4000;
var bookList = [];
var verified = 'blank';
var bookData = {};
const db = new pg.Client({
  user: "postgres",
  host: "localhost",
  database: "booklist",
  password: "hanun",
  port: 5432,
});

db.connect();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));


app.get('/', async (req, res) => {
    bookList = await loadBooks();
    
    res.render('index.ejs', {
        bookList: bookList

    });
});

app.get('/add-book', (req, res ) => {
    res.render('add.ejs', {
        verified: verified
    });

});

app.post('/add-book', async (req, res) => {
    var isbn = req.body.isbn;
    console.log(isbn);
    bookData = await fetchBookDetails(isbn);
    if (bookData.isbn === isbn) {
        verified = 'yes';
    }
    else {
        verified = 'no';
    }
    res.redirect('/add-book');

});

app.post('/save-book', async (req, res) => {
    var title = bookData.title;
    var author = bookData.author;
    var isbn = bookData.isbn;
    var notes = req.body.notes;
    console.log(title, author, isbn, notes);
    const insertQuery = 'INSERT INTO booklist (title, author, notes, isbn) VALUES ($1, $2, $3, $4)';
    const values = [title, author, notes, isbn];
    await db.query(insertQuery, values);
    verified = 'blank';
    res.redirect('/');
});

app.post('/delete-book', async (req, res) => {
    console.log(req.body.bookId);
    const deleteQuery = 'DELETE FROM booklist WHERE id = $1';
    const values = [req.body.bookId];
    await db.query(deleteQuery, values);
    res.redirect('/');
});







app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});



async function loadBooks() {
    
const List = await db.query('SELECT * FROM booklist');

return List.rows;

}

async function fetchBookDetails(isbn) {
    try {
        const response = await axios.get(`https://openlibrary.org/search.json?isbn=${isbn}`);
        const authorArray = response.data.docs[0].author_name;
        const authorList = authorArray.join(', ');
        console.log(authorList);
        console.log(response.data.docs[0].title);
        return {title: response.data.docs[0].title, author: authorList, isbn: isbn};
    }
    catch (error) {
        console.error('Error fetching book details:', error);
    }
}
