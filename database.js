const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, 'social-network.db'),
    logging: false
});

const User = sequelize.define('User', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    username: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        defaultValue: 'kirill'
    },
    displayName: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'Фокеев Кирилл Константа в C#'
    },
    role: {
        type: DataTypes.ENUM('admin', 'user', 'guest'),
        defaultValue: 'admin'
    },
    profession: {
        type: DataTypes.STRING,
        defaultValue: 'Web дизайнер'
    },
    location: {
        type: DataTypes.STRING,
        defaultValue: 'Оренбург, Россия'
    },
    bio: {
        type: DataTypes.TEXT,
        defaultValue: 'Суперский программист\nлюблю 1С:3\nОбожаю ОКЭИ'
    },
    avatar: {
        type: DataTypes.STRING,
        defaultValue: '/img/Intersect (1).png'
    },
    followersCount: {
        type: DataTypes.INTEGER,
        defaultValue: 1200
    },
    followingCount: {
        type: DataTypes.INTEGER,
        defaultValue: 680
    },
    photosCount: {
        type: DataTypes.INTEGER,
        defaultValue: 245
    },
    interests: {
        type: DataTypes.TEXT,
        defaultValue: 'Глушить хмельное и егермейстер\nКодить 1С\nксОЧКА'
    }
}, {
    timestamps: true
});

const Post = sequelize.define('Post', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    imageUrl: {
        type: DataTypes.STRING
    },
    likesCount: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    commentsCount: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    sharesCount: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    isLiked: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    }
}, {
    timestamps: true
});

const Photo = sequelize.define('Photo', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    url: {
        type: DataTypes.STRING,
        allowNull: false
    },
    caption: {
        type: DataTypes.STRING
    }
}, {
    timestamps: true
});

const Friend = sequelize.define('Friend', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    avatar: {
        type: DataTypes.STRING,
        allowNull: false
    }
}, {
    timestamps: false
});

User.hasMany(Post, { foreignKey: 'userId', onDelete: 'CASCADE' });
Post.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(Photo, { foreignKey: 'userId', onDelete: 'CASCADE' });
Photo.belongsTo(User, { foreignKey: 'userId' });

async function initializeDatabase() {
    try {

        await sequelize.sync({ force: false });
        console.log('База данных подключена и синхронизирована');

        const userCount = await User.count();
        
        if (userCount === 0) {
            console.log('Создаем демо-данные...');

            const demoUser = await User.create({
                username: 'kirill',
                displayName: 'Фокеев Кирилл Константа в C#',
                role: 'admin',
                profession: 'Web дизайнер',
                location: 'Оренбург, Россия',
                bio: 'Суперский программист\nлюблю 1С:3\nОбожаю ОКЭИ',
                avatar: '/img/Intersect (1).png',
                followersCount: 1200,
                followingCount: 680,
                photosCount: 245,
                interests: 'Глушить хмельное и егермейстер\nКодить 1С\nксОЧКА'
            });

            await Post.create({
                userId: demoUser.id,
                content: 'Дела потихоньку. Как_то справляемся',
                imageUrl: '/img/Rectangle 19.png',
                likesCount: 1500,
                commentsCount: 156,
                sharesCount: 20200,
                isLiked: false
            });

            const demoPhotos = [
                { userId: demoUser.id, url: '/img/Rectangle 15.png', caption: 'Фото 1' },
                { userId: demoUser.id, url: '/img/Rectangle 16.png', caption: 'Фото 2' },
                { userId: demoUser.id, url: '/img/Rectangle 17.png', caption: 'Фото 3' },
                { userId: demoUser.id, url: '/img/Rectangle 18.png', caption: 'Фото 4' }
            ];
            
            for (const photo of demoPhotos) {
                await Photo.create(photo);
            }

            const demoFriends = [
                { name: 'Андрей', avatar: '/img/Ellipse 2.png' },
                { name: 'Генрих', avatar: '/img/Ellipse 3.png' },
                { name: 'Геннадий', avatar: '/img/Ellipse 4.png' }
            ];
            
            for (const friend of demoFriends) {
                await Friend.create(friend);
            }
            
            console.log('Демо-данные успешно созданы');
        }
        
        return true;
    } catch (error) {
        console.error('Ошибка при инициализации базы данных:', error);
        return false;
    }
}

module.exports = {
    sequelize,
    User,
    Post,
    Photo,
    Friend,
    initializeDatabase
};