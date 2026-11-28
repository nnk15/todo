require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

// Nếu đã cấu hình DATABASE_URL (ví dụ từ Neon) thì dùng PostgreSQL,
// nếu chưa có thì tự lưu tạm trên RAM để dễ chạy thử trên máy.
const hasDB = Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
let pool = null;
let memoryTodos = [];
let nextId = 1;

if (hasDB) {
  const isLocal =
    process.env.DATABASE_URL.includes('localhost') ||
    process.env.DATABASE_URL.includes('127.0.0.1');

  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });
}

// Tự động tạo bảng todos nếu chưa tồn tại trong PostgreSQL
async function initDB() {
  if (!hasDB) {
    console.log('Chưa có DATABASE_URL -> Đang chạy chế độ lưu tạm trên RAM (chỉ dùng để thử trên máy).');
    return;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS todos (
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  console.log('Kết nối PostgreSQL thành công.');
}

// 1. Kiểm tra trạng thái server
app.get('/health', (req, res) => {
  res.json({ status: 'ok', storage: hasDB ? 'postgresql' : 'memory' });
});

// 2. Lấy danh sách tất cả công việc
app.get('/api/todos', async (req, res) => {
  try {
    if (!hasDB) return res.json([...memoryTodos].reverse());
    const result = await pool.query('SELECT * FROM todos ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Lỗi lấy danh sách: ' + err.message });
  }
});

// 3. Thêm công việc mới
app.post('/api/todos', async (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) {
    return res.status(400).json({ error: 'Vui lòng nhập nội dung công việc' });
  }

  try {
    if (!hasDB) {
      const todo = {
        id: nextId++,
        title,
        completed: false,
        created_at: new Date().toISOString(),
      };
      memoryTodos.push(todo);
      return res.status(201).json(todo);
    }

    const result = await pool.query(
      'INSERT INTO todos (title) VALUES ($1) RETURNING *',
      [title]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Lỗi thêm công việc: ' + err.message });
  }
});

// 4. Đổi trạng thái hoàn thành / chưa hoàn thành
app.patch('/api/todos/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'ID không hợp lệ' });

  try {
    if (!hasDB) {
      const todo = memoryTodos.find((item) => item.id === id);
      if (!todo) return res.status(404).json({ error: 'Không tìm thấy công việc' });
      todo.completed = !todo.completed;
      return res.json(todo);
    }

    const result = await pool.query(
      'UPDATE todos SET completed = NOT completed WHERE id = $1 RETURNING *',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Không tìm thấy công việc' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Lỗi cập nhật: ' + err.message });
  }
});

// 5. Xóa công việc
app.delete('/api/todos/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'ID không hợp lệ' });

  try {
    if (!hasDB) {
      const index = memoryTodos.findIndex((item) => item.id === id);
      if (index === -1) return res.status(404).json({ error: 'Không tìm thấy công việc' });
      memoryTodos.splice(index, 1);
      return res.json({ deleted: true });
    }

    const result = await pool.query(
      'DELETE FROM todos WHERE id = $1 RETURNING id',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Không tìm thấy công việc' });
    }
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi xóa công việc: ' + err.message });
  }
});

const PORT = process.env.PORT || 3000;
initDB()
  .then(() => {
    app.listen(PORT, () => console.log(`Server chạy tại http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Không thể khởi động server / kết nối DB:', err.message);
    process.exit(1);
  });
