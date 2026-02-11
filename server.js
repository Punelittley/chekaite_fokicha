const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(__dirname));
app.use('/img', express.static(path.join(__dirname, 'img')));

app.get('/api/user/:username', async (req, res) => {
    try {
        const user = await db.User.findOne({
            where: { username: req.params.username },
            include: [
                { 
                    model: db.Post,
                    order: [['createdAt', 'DESC']]
                },
                { 
                    model: db.Photo,
                    order: [['createdAt', 'DESC']]
                }
            ]
        });
        
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        
        const friends = await db.Friend.findAll();
        
        res.json({
            ...user.toJSON(),
            friends
        });
    } catch (error) {
        console.error('Ошибка при получении пользователя:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

app.put('/api/user/:id', async (req, res) => {
    try {
        const { displayName, profession, bio } = req.body;
        
        const user = await db.User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        
        await user.update({
            displayName: displayName || user.displayName,
            profession: profession || user.profession,
            bio: bio || user.bio
        });
        
        res.json({ message: 'Профиль обновлен', user });
    } catch (error) {
        console.error('Ошибка при обновлении профиля:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

app.post('/api/posts', async (req, res) => {
    try {
        const { userId, content, imageUrl } = req.body;
        
        const post = await db.Post.create({
            userId,
            content,
            imageUrl,
            likesCount: 0,
            commentsCount: 0,
            sharesCount: 0,
            isLiked: false
        });
        
        res.status(201).json({ message: 'Пост создан', post });
    } catch (error) {
        console.error('Ошибка при создании поста:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

app.post('/api/posts/:id/like', async (req, res) => {
    try {
        const post = await db.Post.findByPk(req.params.id);
        if (!post) {
            return res.status(404).json({ error: 'Пост не найден' });
        }
        
        const newLikeCount = post.isLiked ? post.likesCount - 1 : post.likesCount + 1;
        
        await post.update({
            likesCount: newLikeCount,
            isLiked: !post.isLiked
        });
        
        res.json({ message: 'Лайк обновлен', post });
    } catch (error) {
        console.error('Ошибка при лайке поста:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

app.delete('/api/posts/:id', async (req, res) => {
    try {
        const post = await db.Post.findByPk(req.params.id);
        if (!post) {
            return res.status(404).json({ error: 'Пост не найден' });
        }
        
        await post.destroy();
        res.json({ message: 'Пост удален' });
    } catch (error) {
        console.error('Ошибка при удалении поста:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

app.get('/api/user/:id/photos', async (req, res) => {
    try {
        const photos = await db.Photo.findAll({
            where: { userId: req.params.id },
            order: [['createdAt', 'DESC']]
        });
        
        res.json(photos);
    } catch (error) {
        console.error('Ошибка при получении фото:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

app.put('/api/user/:id/role', async (req, res) => {
    try {
        const { role } = req.body;
        const user = await db.User.findByPk(req.params.id);
        
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        
        await user.update({ role });
        res.json({ message: 'Роль обновлена', user });
    } catch (error) {
        console.error('Ошибка при изменении роли:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

app.post('/api/messages', async (req, res) => {
    try {
        const { toUserId, text } = req.body;
        
        res.json({ 
            message: 'Сообщение отправлено',
            toUserId,
            text,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Ошибка при отправке сообщения:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

async function startServer() {
    const dbInitialized = await db.initializeDatabase();
    
    if (dbInitialized) {
        app.listen(PORT, () => {
            console.log(`Сервер запущен на http://localhost:${PORT}`);
            console.log(`API доступен по адресу http://localhost:${PORT}/api`);
        });
    } else {
        console.error('Не удалось инициализировать базу данных. Сервер не запущен.');
    }
}

startServer();