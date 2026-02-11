const API_BASE_URL = 'http://localhost:3000/api';
let currentUser = null;
let currentRole = 'admin';
let isLiked = false;
let newPosts = [];
let postPhoto = null;

const DEMO_PHOTOS = [
    "/img/Rectangle 15.png",
    "/img/Rectangle 16.png",
    "/img/Rectangle 17.png",
    "/img/Rectangle 18.png",
    "/img/Rectangle 19.png",
    "/img/Rectangle 21.png"
];

async function initializeApp() {
    try {
        const response = await fetch(`${API_BASE_URL}/user/kirill`);
        if (!response.ok) {
            throw new Error('Не удалось загрузить данные пользователя');
        }
        
        currentUser = await response.json();
        
        updateProfileDisplay(currentUser);
        renderFriends(currentUser.friends);
        renderPhotos(currentUser.Photos);
        renderPosts(currentUser.Posts);
        
        setRole('admin');
        
        setupEventListeners();
        
    } catch (error) {
        console.error('Ошибка при загрузке данных:', error);
        loadLocalData();
    }
}

function updateProfileDisplay(user) {
    const nameElement = document.querySelector('.fio h1');
    const adminSpan = document.getElementById('admin_label');
    
    nameElement.innerHTML = user.displayName + ' ' + adminSpan.outerHTML;
    document.getElementById('profile_profession').textContent = user.profession;
    document.getElementById('profile_about').innerHTML = user.bio.replace(/\n/g, '<br>');
    
    document.querySelector('.bio p:nth-child(1)').textContent = formatNumber(user.followersCount) + ' Подписчиков';
    document.querySelector('.bio p:nth-child(2)').textContent = formatNumber(user.followingCount) + ' Подписки';
    document.getElementById('photo_count').textContent = user.photosCount + ' Фото';
    
    if (user.interests) {
        document.querySelector('.interests p').innerHTML = user.interests.replace(/\n/g, '<br>');
    }
}

function renderFriends(friends) {
    const friendsContainer = document.querySelector('.friends .list');
    if (!friendsContainer || !friends) return;
    
    friendsContainer.innerHTML = '';
    
    friends.forEach(friend => {
        const friendElement = document.createElement('div');
        friendElement.className = 'friend';
        friendElement.innerHTML = `
            <img src="${friend.avatar}" alt="${friend.name}">
            <p>${friend.name}</p>
        `;
        friendsContainer.appendChild(friendElement);
    });
}

function renderPhotos(photos) {
    const photoContainer = document.querySelector('.photo .img');
    if (!photoContainer || !photos) return;
    
    photoContainer.innerHTML = '';
    
    photos.slice(0, 4).forEach(photo => {
        const imgElement = document.createElement('img');
        imgElement.src = photo.url;
        imgElement.alt = photo.caption || 'Фото';
        photoContainer.appendChild(imgElement);
    });
}

function renderPosts(posts) {
    const postsContainer = document.getElementById('posts_container');
    if (!postsContainer || !posts) return;
    
    const originalPost = postsContainer.querySelector('#original_post');
    postsContainer.innerHTML = '';
    
    if (originalPost) {
        postsContainer.appendChild(originalPost);
    }
    
    posts.forEach(post => {
        if (post.id) { 
            const postElement = createPostElement(post);
            postsContainer.insertBefore(postElement, originalPost);
        }
    });
}

function createPostElement(post) {
    const postDiv = document.createElement('div');
    postDiv.className = 'new_post';
    postDiv.id = `post_${post.id}`;
    
    const postDate = post.createdAt ? new Date(post.createdAt) : new Date();
    const formattedDate = postDate.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
    
    let postContent = `
        <div class="new_post_header">
            <img src="${currentUser.avatar || '/img/Intersect (1).png'}" alt="Аватар">
            <div>
                <h4>${currentUser.displayName}</h4>
                <span>${formattedDate}</span>
            </div>
        </div>
    `;

    if (post.content) {
        postContent += `
            <div class="new_post_content">
                ${post.content}
            </div>
        `;
    }

    if (post.imageUrl) {
        postContent += `
            <img src="${post.imageUrl}" alt="Фото в посте" class="new_post_image">
        `;
    }

    postContent += `
        <div class="new_post_params">
            <div class="new_post_group1">
                <div class="new_post_param" onclick="likePost(${post.id})">
                    <img src="/img/Vector (3).svg" alt="Лайк" id="like_icon_${post.id}">
                    <p id="like_count_${post.id}">${formatNumber(post.likesCount)}</p>
                </div>
                <div class="new_post_param" onclick="commentPost(${post.id})">
                    <img src="/img/Vector (4).svg" alt="Комментарии">
                    <p id="comment_count_${post.id}">${post.commentsCount}</p>
                </div>
            </div>
            
            <div class="new_post_param" onclick="sharePost(${post.id})">
                <img src="/img/Vector (5).svg" alt="Репосты">
                <p id="share_count_${post.id}">${formatNumber(post.sharesCount)}</p>
            </div>
            
            ${currentRole === 'admin' ? `
            <div class="post_admin_actions">
                <button class="post_action_delete" onclick="deletePost(${post.id})">
                    Удалить
                </button>
            </div>
            ` : ''}
        </div>
    `;
    
    postDiv.innerHTML = postContent;
    return postDiv;
}

function formatNumber(num) {
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num;
}

function setRole(role) {
    currentRole = role;
    
    document.querySelectorAll('.role_panel button').forEach(btn => {
        btn.classList.remove('active_role');
    });
    document.getElementById('role_' + role).classList.add('active_role');
    
    const editBtn = document.getElementById('btn_edit');
    const adminLabel = document.getElementById('admin_label');
    const postInput = document.getElementById('post_text');
    const sendBtn = document.getElementById('send_post_btn');
    const photoBtn = document.getElementById('add_photo_btn');
    
    updateUserRole(role);
    
    if (role === 'guest') {
        editBtn.style.display = 'none';
        adminLabel.style.display = 'none';
        postInput.disabled = true;
        postInput.placeholder = "Войдите, чтобы публиковать посты";
        sendBtn.style.opacity = "0.5";
        sendBtn.style.cursor = "not-allowed";
        photoBtn.style.opacity = "0.5";
        photoBtn.style.cursor = "not-allowed";
        editBtn.disabled = true;
    } 
    else if (role === 'admin') {
        editBtn.style.display = 'block';
        adminLabel.style.display = 'inline';
        postInput.disabled = false;
        postInput.placeholder = "Поделитесь своими мыслями...";
        sendBtn.style.opacity = "1";
        sendBtn.style.cursor = "pointer";
        photoBtn.style.opacity = "1";
        photoBtn.style.cursor = "pointer";
        editBtn.disabled = false;
    } 
    else {
        editBtn.style.display = 'block';
        adminLabel.style.display = 'none';
        postInput.disabled = false;
        postInput.placeholder = "Поделитесь своими мыслями...";
        sendBtn.style.opacity = "1";
        sendBtn.style.cursor = "pointer";
        photoBtn.style.opacity = "1";
        photoBtn.style.cursor = "pointer";
        editBtn.disabled = false;
    }
}

async function updateUserRole(role) {
    try {
        if (currentUser && currentUser.id) {
            await fetch(`${API_BASE_URL}/user/${currentUser.id}/role`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role })
            });
        }
    } catch (error) {
        console.error('Ошибка при обновлении роли:', error);
    }
}

function actionEdit() {
    if (currentRole === 'guest') {
        alert("Гости не могут редактировать профиль!");
        return;
    }
    
    const currentName = document.querySelector('.fio h1').childNodes[0].textContent.trim();
    const currentProfession = document.getElementById('profile_profession').textContent;
    const currentAbout = document.getElementById('profile_about').textContent.replace(/<br>/g, '\n');
    
    document.getElementById('edit_name').value = currentName;
    document.getElementById('edit_profession').value = currentProfession;
    document.getElementById('edit_about').value = currentAbout;
    document.getElementById('modal_edit_box').style.display = 'flex';
}

async function saveProfile() {
    try {
        const newName = document.getElementById('edit_name').value;
        const newProfession = document.getElementById('edit_profession').value;
        const newAbout = document.getElementById('edit_about').value;
        
        if (currentUser && currentUser.id) {
            const response = await fetch(`${API_BASE_URL}/user/${currentUser.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    displayName: newName,
                    profession: newProfession,
                    bio: newAbout
                })
            });
            
            if (response.ok) {
                const result = await response.json();
                updateProfileDisplay(result.user);
                alert("Профиль успешно сохранен!");
                closeModals();
            } else {
                alert("Ошибка при сохранении профиля");
            }
        } else {
            updateProfileDisplay(newName, newProfession, newAbout);
            alert("Профиль успешно сохранен локально!");
            closeModals();
        }
    } catch (error) {
        console.error('Ошибка при сохранении профиля:', error);
        alert("Ошибка при сохранении профиля");
    }
}

function actionMsg() {
    if (currentRole === 'guest') {
        alert("Гости не могут писать сообщения. Войдите в аккаунт!");
    } else {
        document.getElementById('modal_msg_box').style.display = 'flex';
    }
}

async function sendMessage() {
    try {
        const text = document.getElementById('msg_text').value;
        if (!text.trim()) {
            alert("Введите текст сообщения!");
            return;
        }
        
        if (currentUser && currentUser.id) {
            const response = await fetch(`${API_BASE_URL}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    toUserId: currentUser.id,
                    text: text
                })
            });
            
            if (response.ok) {
                alert("Сообщение отправлено!");
                document.getElementById('msg_text').value = "";
                closeModals();
            } else {
                alert("Ошибка при отправке сообщения");
            }
        } else {
            alert("Сообщение отправлено: " + text);
            document.getElementById('msg_text').value = "";
            closeModals();
        }
    } catch (error) {
        console.error('Ошибка при отправке сообщения:', error);
        alert("Ошибка при отправке сообщения");
    }
}

async function createNewPost() {
    if (currentRole === 'guest') {
        alert("Гости не могут публиковать посты. Войдите в аккаунт!");
        return;
    }
    
    const postText = document.getElementById('post_text').value;
    const photoUrl = postPhoto || null;
    
    if (!postText.trim() && !photoUrl) {
        alert("Пост не может быть пустым! Добавьте текст или фото.");
        return;
    }

    try {
        if (currentUser && currentUser.id) {
            const response = await fetch(`${API_BASE_URL}/posts`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: currentUser.id,
                    content: postText,
                    imageUrl: photoUrl
                })
            });
            
            if (response.ok) {
                const result = await response.json();
                
                if (currentUser.Posts) {
                    currentUser.Posts.unshift(result.post);
                } else {
                    currentUser.Posts = [result.post];
                }
                
                renderPosts(currentUser.Posts);
                document.getElementById('post_text').value = "";
                removePhotoPreview();
                alert("Пост успешно опубликован!");
            } else {
                alert("Ошибка при публикации поста");
            }
        } else {
            const newPost = {
                id: Date.now(),
                content: postText,
                imageUrl: photoUrl,
                likesCount: 0,
                commentsCount: 0,
                sharesCount: 0,
                isLiked: false,
                createdAt: new Date()
            };
            
            if (!currentUser.Posts) currentUser.Posts = [];
            currentUser.Posts.unshift(newPost);
            renderPosts(currentUser.Posts);
            document.getElementById('post_text').value = "";
            removePhotoPreview();
            alert("Пост успешно опубликован локально!");
        }
    } catch (error) {
        console.error('Ошибка при создании поста:', error);
        alert("Ошибка при публикации поста");
    }
}

function addPhotoToPost() {
    if (currentRole === 'guest') {
        alert("Гости не могут добавлять фото. Войдите в аккаунт!");
        return;
    }

    const randomPhoto = DEMO_PHOTOS[Math.floor(Math.random() * DEMO_PHOTOS.length)];
    postPhoto = randomPhoto;

    document.getElementById('preview_image').src = randomPhoto;
    document.getElementById('photo_preview').style.display = 'block';
}

function removePhotoPreview() {
    postPhoto = null;
    document.getElementById('photo_preview').style.display = 'none';
    document.getElementById('preview_image').src = '';
}

async function likePost(postId) {
    if (currentRole === 'guest') {
        alert("Гости не могут ставить лайки. Войдите в аккаунт!");
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/posts/${postId}/like`, {
            method: 'POST'
        });
        
        if (response.ok) {
            const result = await response.json();
            
            const likeCountElement = document.getElementById(`like_count_${postId}`);
            const likeIconElement = document.getElementById(`like_icon_${postId}`);
            
            if (likeCountElement) {
                likeCountElement.textContent = formatNumber(result.post.likesCount);
                
                if (result.post.isLiked) {
                    likeCountElement.style.color = 'red';
                    likeIconElement.style.filter = 'invert(20%) sepia(100%) saturate(7483%) hue-rotate(359deg) brightness(103%) contrast(121%)';
                } else {
                    likeCountElement.style.color = 'inherit';
                    likeIconElement.style.filter = 'none';
                }
            }
        }
    } catch (error) {
        console.error('Ошибка при лайке:', error);
        alert("Ошибка при установке лайка");
    }
}

function commentPost(postId) {
    if (currentRole === 'guest') {
        alert("Гости не могут комментировать. Войдите в аккаунт!");
        return;
    }
    
    const comment = prompt("Введите ваш комментарий:");
    if (comment && comment.trim()) {
        const commentCountElement = document.getElementById(`comment_count_${postId}`);
        if (commentCountElement) {
            const currentCount = parseInt(commentCountElement.textContent) || 0;
            commentCountElement.textContent = currentCount + 1;
            alert("Комментарий добавлен!");
        }
    }
}

function sharePost(postId) {
    const shareCountElement = document.getElementById(`share_count_${postId}`);
    if (shareCountElement) {
        const currentCount = parseInt(shareCountElement.textContent) || 0;
        shareCountElement.textContent = formatNumber(currentCount + 1);
        alert("Пост успешно опубликован в вашей ленте!");
    }
}

async function deletePost(postId) {
    if (currentRole !== 'admin') {
        alert("Только администратор может удалять посты!");
        return;
    }
    
    if (confirm("Вы уверены, что хотите удалить этот пост?")) {
        try {
            const response = await fetch(`${API_BASE_URL}/posts/${postId}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                if (currentUser.Posts) {
                    currentUser.Posts = currentUser.Posts.filter(post => post.id !== postId);
                }
                
                const postElement = document.getElementById(`post_${postId}`);
                if (postElement) {
                    postElement.remove();
                }
                
                alert("Пост удален!");
            } else {
                alert("Ошибка при удалении поста");
            }
        } catch (error) {
            console.error('Ошибка при удалении поста:', error);
            alert("Ошибка при удалении поста");
        }
    }
}

function closeModals() {
    document.getElementById('modal_msg_box').style.display = 'none';
    document.getElementById('modal_edit_box').style.display = 'none';
}

function setupEventListeners() {
    document.getElementById('post_text').addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            createNewPost();
        }
    });

    window.addEventListener('click', function(event) {
        if (event.target.className === 'modal_overlay') {
            closeModals();
        }
    });
    
    const originalLikeBtn = document.querySelector('#original_post .param');
    if (originalLikeBtn) {
        originalLikeBtn.addEventListener('click', function() {
            if (currentRole === 'guest') {
                alert("Гости не могут ставить лайки. Войдите в аккаунт!");
                return;
            }
            
            isLiked = !isLiked;
            const count = document.getElementById('like_count');
            const icon = document.getElementById('like_icon');
            
            if (isLiked) {
                count.innerText = "1.501";
                count.style.color = "red";
                icon.style.filter = "invert(20%) sepia(100%) saturate(7483%) hue-rotate(359deg) brightness(103%) contrast(121%)";
            } else {
                count.innerText = "1.5K";
                count.style.color = "inherit";
                icon.style.filter = "none";
            }
        });
    }
}

function loadLocalData() {
    currentUser = {
        id: 1,
        displayName: 'Фокеев Кирилл Константа в C#',
        profession: 'Web дизайнер',
        bio: 'Суперский программист\nлюблю 1С:3\nОбожаю ОКЭИ',
        avatar: '/img/Intersect (1).png',
        followersCount: 1200,
        followingCount: 680,
        photosCount: 245,
        interests: 'Глушить хмельное и егермейстер\nКодить 1С\nксОЧКА',
        friends: DEMO_FRIENDS,
        Photos: [
            { url: '/img/Rectangle 15.png', caption: 'Фото 1' },
            { url: '/img/Rectangle 16.png', caption: 'Фото 2' },
            { url: '/img/Rectangle 17.png', caption: 'Фото 3' },
            { url: '/img/Rectangle 18.png', caption: 'Фото 4' }
        ],
        Posts: []
    };
    
    updateProfileDisplay(currentUser);
    renderFriends(currentUser.friends);
    renderPhotos(currentUser.Photos);
    renderPosts(currentUser.Posts);
    setRole('admin');
    setupEventListeners();
}

window.onload = initializeApp;