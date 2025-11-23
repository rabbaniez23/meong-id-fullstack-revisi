<template>
    <main>
        <section class="page-header">
            <div class="container">
                <h1>Komunitas Pecinta Kucing</h1>
                <p>Berbagi pengalaman, tips, dan terhubung dengan sesama pecinta kucing</p>
                
                <div class="community-header-buttons">
                    <div class="dropdown">
                        <button id="category-btn" class="btn btn-primary btn-fulldrop">
                            {{ selectedCategory }}
                        </button>
                        <div id="dropdown-menu" class="dropdown-menu">
                            <a href="#" @click.prevent="selectCategory('Semua Kategori')">Semua Kategori</a>
                            <a href="#" @click.prevent="selectCategory('Kesehatan')">Kesehatan</a>
                            <a href="#" @click.prevent="selectCategory('Perawatan')">Perawatan</a>
                            <a href="#" @click.prevent="selectCategory('Nutrisi')">Nutrisi</a>
                            <a href="#" @click.prevent="selectCategory('Adopsi')">Adopsi</a>
                            <a href="#" @click.prevent="selectCategory('Perilaku')">Perilaku</a>
                            <a href="#" @click.prevent="selectCategory('Tips & Trik')">Tips & Trik</a>
                        </div>
                    </div>
                    <button @click="closePopup(); showPopup = true" class="btn btn-primary btn-fulldrop">➕ Buat Post</button>
                </div>
            </div>
        </section>

        <section class="community-section">
            <div class="container">
                <div class="community-layout">
                    <div class="posts-container">
                        <div class="post-card" v-for="(post, index) in filteredPosts" :key="index">
                            
                            <div class="post-header">
                                <div class="post-user">
                                    <div class="user-avatar">{{ post.avatar }}</div>
                                    <div class="user-info">
                                        <h4>{{ post.user }}</h4>
                                        <p class="post-time">{{ post.tanggal }}</p>
                                    </div>
                                </div>
                                
                                <div class="post-header-right">
                                    <div class="post-category-badge" :class="categoryClass(post.kategori)">
                                        {{ post.kategori }}
                                    </div>
                                    
                                </div>
                            </div>
                            
                            <div class="post-content">
                                <div class="text-content">
                                    <h3>{{ post.judul }}</h3>
                                    <p>{{ post.isi }}</p>
                                </div>
                                <div v-if="post.foto" class="post-image-container">
                                    <img :src="post.foto" :alt="post.judul" class="post-image" />
                                </div>
                            </div>
                            
                            <div class="post-footer">
                                <div class=""footer-left>
                                    <span class="post-stat post-stat-clickable" @click="toggleComments(index)">
                                        💬 {{ countTotalComments(post) }} Komentar
                                    </span>
                                    <span class="post-stat post-stat-clickable like-area" @click="toggleLike(index)">
                                        <span :class="['heart-icon', { liked: post.disukai }]">❤️</span>
                                        {{ post.suka }} suka
                                        <transition name="pop-heart">
                                            <span v-if="post.showHeart" class="heart-pop">❤️</span>
                                        </transition>
                                    </span>
                                    <span class="post-stat post-stat-clickable share-area" @click="sharePost(post)">
                                        <span class="share-icon">📤</span>Bagikan
                                    </span>
                                </div>
                                <div v-if="currentUserId === post.authorId" class="footer-right">
                                    <button @click="openEditModal(post)" class="btn-icon edit" title="Edit">✏️</button>
                                    <button @click="confirmDeleteAction('post', post.id)" class="btn-icon delete">🗑️</button>
                                </div>
                            </div>

                            <div class="comment-section" v-if="activePostIndexForComments === index">
                                <div class="comment-title"><h4>Diskusi</h4></div>
                                <div class="comment-list">
                                    <div class="comment-thread" v-for="(comment, cIndex) in post.comments" :key="cIndex">
                                        <div class="comment-item parent-item">
                                            <div class="comment-user-avatar">{{ comment.user.charAt(0) }}</div>
                                            <div class="comment-content-wrapper">
                                                <div class="comment-body">
                                                    <strong>{{ comment.user }}:</strong> {{ comment.text }}
                                                </div>
                                                <div class="comment-actions-row">
                                                    <button class="btn-reply" @click="toggleReplyForm(comment.id)">Balas</button>
                                                    <button @click="confirmDeleteAction('comment', comment.id)" class="btn-delete-comment">Hapus</button>
                                                </div>
                                            </div>
                                        </div>

                                        <div v-if="activeReplyId === comment.id" class="reply-input-area">
                                            <div class="reply-arrow">↳</div>
                                            <input type="text" v-model="replyDrafts[comment.id]" placeholder="Tulis balasan..." class="reply-input" @keyup.enter="submitComment(post.id, comment.id)" />
                                            <button class="btn-reply-send" @click="submitComment(post.id, comment.id)">➤</button>
                                        </div>

                                        <div class="replies-container" v-if="comment.replies && comment.replies.length > 0">
                                            <div class="comment-item reply-item" v-for="(reply, rIndex) in comment.replies" :key="rIndex">
                                                <div class="comment-user-avatar sm">{{ reply.user.charAt(0) }}</div>
                                                <div class="comment-content-wrapper">
                                                    <div class="comment-body">
                                                        <strong>{{ reply.user }}:</strong> {{ reply.text }}
                                                    </div>
                                                    <div v-if="currentUserId === reply.userId" class="comment-actions-row">
                                                        <button @click="deleteComment(reply.id)" class="btn-delete-comment">Hapus</button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div v-if="post.comments.length === 0" class="no-comments">Belum ada komentar.</div>
                                </div>
                                <div class="comment-input-area main-input">
                                    <input type="text" v-model="commentDrafts[post.id]" placeholder="Komentar baru..." class="comment-input" @keyup.enter="submitComment(post.id)" />
                                    <button class="btn-comment-send" @click="submitComment(post.id)">Kirim</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <div v-if="showPopup" class="popup">
            <div class="popup__content">
                <div class="form">
                    <h2>{{ isEditing ? 'Edit Postingan' : 'Buat Post Baru' }}</h2>
                    
                    <div class="form-group">
                        <label>Kategori</label>
                        <select v-model="newPost.kategori">
                            <option value="" disabled selected>Pilih Kategori</option>
                            <option value="Kesehatan">Kesehatan</option>
                            <option value="Perawatan">Perawatan</option>
                            <option value="Nutrisi">Nutrisi</option>
                            <option value="Adopsi">Adopsi</option>
                            <option value="Perilaku">Perilaku</option>
                            <option value="Tips & Trik">Tips & Trik</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Judul Post</label>
                        <input type="text" v-model="newPost.judul" placeholder="Judul..." />
                    </div>
                    <div class="form-group">
                        <label>Isi Post</label>
                        <textarea v-model="newPost.isi" rows="5" placeholder="Isi..."></textarea>
                    </div>
                    <div class="form-group">
                        <label>Upload Foto</label>
                        <input type="file" @change="handleFileUpload" accept="image/*" />
                        <div v-if="newPost.foto" class="new-post-preview mt-2">
                            <img :src="newPost.foto" style="max-height: 100px; border-radius: 5px; margin-top:5px;">
                            <small v-if="isEditing" style="display:block; color:#666">(Biarkan kosong jika tidak ingin ganti foto)</small>
                        </div>
                    </div>
                    
                    <div class="modal-buttons">
                        <button class="btn-posting" @click="submitPost">
                            {{ isEditing ? 'Simpan Perubahan' : 'Posting' }}
                        </button>
                        <button class="btn-batal" @click="closePopup">Batal</button>
                    </div>
                </div>
            </div>
        </div>
        <div v-if="showDeleteModal" class="popup delete-overlay">
            <div class="popup__content delete-modal">
                <div class="delete-icon">⚠️</div>
                <h3>Hapus {{ deleteType === 'post' ? 'Postingan' : 'Komentar' }}?</h3>
                <p>Apakah kamu yakin ingin menghapus ini? Tindakan ini tidak dapat dibatalkan.</p>
                
                <div class="modal-buttons delete-buttons">
                    <button class="btn-danger" @click="executeDelete">Ya, Hapus</button>
                    <button class="btn-batal" @click="closeDeleteModal">Batal</button>
                </div>
            </div>
        </div>
    </main>
</template>

<script>
export default {
    name: "CommunityView",
    data() {
        return {
            showPopup: false,
            showDeleteModal: false,
            deleteType: null, // post atau coment
            deleteTargetId: null, // ID yang mau di hapus
            selectedCategory: "Semua Kategori",
            
            // State UI
            activePostIndexForComments: null,
            activeReplyId: null,
            
            // State EDIT
            isEditing: false,
            editingPostId: null,

            // Data
            newPost: { kategori: "", judul: "", isi: "", foto: null },
            commentDrafts: {}, 
            replyDrafts: {},
            posts: [],
            currentUserId: null,
        };
    },
    computed: {
        filteredPosts() {
            if (this.selectedCategory === "Semua Kategori") return this.posts;
            return this.posts.filter(p => p.kategori === this.selectedCategory);
        }
    },
    methods: {
        async fetchPosts() {
            try {
                const token = localStorage.getItem('token');
                const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
            
                const response = await fetch('http://localhost:3000/posts', {
                    method: 'GET',
                    headers: headers // Kirim token jika ada
                });

                if (!response.ok) throw new Error('Gagal fetch posts');
                this.posts = await response.json();
            } catch (error) {
                console.error(error);
            }
        },

        confirmDeleteAction(type, id) {
            this.deleteType = type;   // Set tipe (post/comment)
            this.deleteTargetId = id; // Set ID
            this.showDeleteModal = true; // Munculkan Modal
        },

        // 2. Trigger saat tombol "Batal" diklik
        closeDeleteModal() {
            this.showDeleteModal = false;
            this.deleteType = null;
            this.deleteTargetId = null;
        },

        // 3. Trigger saat tombol "Ya, Hapus" diklik
        async executeDelete() {
            if (!this.deleteType || !this.deleteTargetId) return;

            const token = localStorage.getItem('token');
            const url = this.deleteType === 'post' 
                ? `http://localhost:3000/posts/${this.deleteTargetId}`
                : `http://localhost:3000/comments/${this.deleteTargetId}`;
            
            try {
                const res = await fetch(url, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });

                if (res.ok) {
                    // alert("Berhasil dihapus!"); // Opsional: Matikan alert biar lebih smooth
                    this.fetchPosts();
                } else {
                    alert("Gagal menghapus.");
                }
            } catch (e) {
                alert("Error jaringan");
            } finally {
                this.closeDeleteModal(); // Tutup modal apa pun hasilnya
            }
        },

        async sharePost(post) {
            // 1. Siapkan data yang mau dibagikan
            const shareData = {
                title: `Postingan dari ${post.user}`,
                text: `🐱 *${post.judul}* \n\n"${post.isi}"\n\nOleh: ${post.user} di Meong.id`,
                url: window.location.href // Mengambil link halaman saat ini
            };
        
            try {
                // 2. Cek apakah browser mendukung fitur Share Native (HP)
                if (navigator.share) {
                    await navigator.share(shareData);
                    // Tidak perlu alert kalau di HP, karena menu HP sudah muncul
                } else {
                    // 3. Fallback untuk Laptop/PC (Copy to Clipboard)
                    // Kita gabungkan teks karena PC jarang support 'url' parameter terpisah di clipboard
                    const textToCopy = `${shareData.text}\n${shareData.url}`;
                    await navigator.clipboard.writeText(textToCopy);
                    alert("Tautan dan isi postingan berhasil disalin! Siap dipaste ke WA/Medsos.");
                }
            } catch (err) {
                console.error("Error sharing:", err);
            }
        },

        // MODIFIKASI: Submit Post (Create atau Update)
        async submitPost() {
            if (!this.newPost.judul || !this.newPost.isi || !this.newPost.kategori) return alert("Lengkapi data!");
            const token = localStorage.getItem('token');
            if (!token) return alert("Login dulu!");

            try {
                let url = 'http://localhost:3000/posts';
                let method = 'POST';

                // Jika Mode Edit, Ganti URL dan Method
                if (this.isEditing) {
                    url = `http://localhost:3000/posts/${this.editingPostId}`;
                    method = 'PUT';
                }

                const res = await fetch(url, {
                    method: method,
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify(this.newPost)
                });
                
                const data = await res.json();
                if (!res.ok) throw new Error(data.message || 'Gagal');
                
                this.closePopup(); // Reset form
                this.fetchPosts();
            } catch (e) { 
                alert("Gagal: " + e.message); 
            }
        },

        // Menyiapkan form untuk Edit
        openEditModal(post) {
            this.isEditing = true;
            this.editingPostId = post.id;
            this.newPost = {
                kategori: post.kategori,
                judul: post.judul,
                isi: post.isi,
                foto: post.foto // Foto lama
            };
            this.showPopup = true;
        },

        // Reset popup
        closePopup() {
            this.showPopup = false;
            this.isEditing = false;
            this.editingPostId = null;
            this.newPost = { kategori: "", judul: "", isi: "", foto: null };
        },

        // Hapus Post
        async deletePost(postId) {
            if(!confirm("Yakin ingin menghapus postingan ini?")) return;
            const token = localStorage.getItem('token');
            try {
                const res = await fetch(`http://localhost:3000/posts/${postId}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    alert("Postingan terhapus");
                    this.fetchPosts();
                } else {
                    alert("Gagal menghapus");
                }
            } catch (e) { alert("Kesalahan jaringan"); }
        },

        // ... Sisa method komentar & like ...
        async submitComment(postId, parentId = null) {
            const token = localStorage.getItem('token');
            if (!token) return alert("Login dulu!");
            let text = parentId ? this.replyDrafts[parentId] : this.commentDrafts[postId];
            if (!text || !text.trim()) return;

            try {
                const res = await fetch(`http://localhost:3000/posts/${postId}/comments`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ text, parentId })
                });
                if (res.ok) {
                    if (parentId) { this.replyDrafts[parentId] = ""; this.activeReplyId = null; } 
                    else { this.commentDrafts[postId] = ""; }
                    this.fetchPosts();
                }
            } catch (e) { console.error(e); }
        },

        async deleteComment(commentId){
            if(!confirm("Hapus komentar?")) return;
            const token = localStorage.getItem('token');
            try {
                const res = await fetch(`http://localhost:3000/comments/${commentId}`, {
                    method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) this.fetchPosts();
            } catch(e){}
        },

        toggleReplyForm(id) { this.activeReplyId = this.activeReplyId === id ? null : id; },
        countTotalComments(post) {
            let total = post.comments.length;
            post.comments.forEach(c => { if(c.replies) total += c.replies.length; });
            return total;
        },
        handleFileUpload(event) {
            const file = event.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (e) => { this.newPost.foto = e.target.result; };
                reader.readAsDataURL(file); 
            }
        },
        async toggleLike(index) {
            const post = this.posts[index];
            const token = localStorage.getItem('token');

            if (!token) {
                alert("Login dulu untuk menyukai postingan! ❤️");
                return;
            }
        
            // 1. Optimistic UI Update (Ubah tampilan dulu biar kerasa cepat)
            const oldStatus = post.disukai;
            const oldCount = post.suka;
        
            post.disukai = !oldStatus;
            post.suka = post.disukai ? oldCount + 1 : oldCount - 1;
            if(post.disukai) {
                post.showHeart = true;
                setTimeout(() => (post.showHeart = false), 600);
            }
        
            // 2. Kirim ke Backend
            try {
                const res = await fetch(`http://localhost:3000/posts/${post.id}/like`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
            
                if (!res.ok) {
                    throw new Error('Gagal like');
                }

                // Opsional: Bisa update data dari respons server untuk memastikan akurasi
                // const data = await res.json(); 
                // post.disukai = data.status; 
            
            } catch (error) {
                // Jika gagal, kembalikan ke status semula (Rollback)
                console.error(error);
                post.disukai = oldStatus;
                post.suka = oldCount;
                alert("Gagal memproses like (Cek koneksi)");
            }
        },

        toggleComments(index) { this.activePostIndexForComments = (this.activePostIndexForComments === index) ? null : index; },
        selectCategory(cat) { this.selectedCategory = cat; },
        categoryClass(kategori) {
            const map = { 
                "Kesehatan": "badge-kesehatan", 
                "Perawatan": "badge-perawatan", 
                "Nutrisi": "badge-nutrisi", 
                "Adopsi": "badge-adopsi", 
                "Perilaku": "badge-perilaku", 
                "Tips & Trik": "badge-tips" 
            };
            return map[kategori] || "";
        }
    },

    mounted() {
        this.fetchPosts();
        const userStr = localStorage.getItem('user');
        if(userStr) { try { this.currentUserId = JSON.parse(userStr).id; } catch(e){} }
        
        const btn = document.getElementById("category-btn");
        const menu = document.getElementById("dropdown-menu");
        if(btn && menu) {
            btn.addEventListener("click", (e) => { e.stopPropagation(); menu.style.display = menu.style.display === 'block' ? 'none' : 'block'; });
            document.addEventListener("click", () => { menu.style.display = 'none'; });
        }
    }
};
</script>

<style scoped>
/* === LAYOUT HEADER POST BARU (FLEXBOX) === */
.post-header {
    display: flex;
    justify-content: space-between; /* Kiri: User, Kanan: Badge+Opsi */
    align-items: flex-start;
    margin-bottom: 15px;
}

/* Kanan: Badge & Tombol Option */
.post-header-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 5px;
}

/* Badge tidak absolute lagi */
.post-category-badge {
    position: static; 
    display: inline-block;
    font-weight: 600;
    font-size: 0.85rem;
    padding: 0.3rem 0.8rem;
    border-radius: 10px;
    color: white;
    box-shadow: 0 2px 5px rgba(0,0,0,0.1);
    text-transform: capitalize;
}

/* Container Tombol Edit/Hapus */
.post-options {
    display: flex;
    gap: 10px;
    margin-top: 5px;
}

.btn-icon {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 1.1rem;
    padding: 5px;
    opacity: 0.7;
    transition: 0.2s;
    border-radius: 5px;
}

.btn-icon:hover {
    opacity: 1;
    background-color: rgba(0,0,0,0.05);
    transform: scale(1.1);
}

.btn-icon.delete:hover {
    color: red;
    background-color: rgba(255, 0, 0, 0.1);
}

.btn-icon.edit:hover {
    color: #3498db;
    background-color: rgba(52, 152, 219, 0.1);
}

.comment-thread { 
    border-bottom: 1px solid #eee; 
    padding-bottom: 10px; 
    margin-bottom: 10px; 
}

.comment-actions-row { 
    display: flex; 
    gap: 12px; 
    margin-top: 4px; 
    font-size: 0.8rem; 
}

.btn-reply { 
    background: none; 
    border: none; 
    color: #7f8c8d; 
    cursor: pointer; 
    font-weight: 600; 
    padding: 0; 
}

.btn-reply:hover { 
    color: var(--soft-green); 
    text-decoration: underline; 
}

.btn-delete-comment { 
    background: none; 
    border: none; 
    color: #e74c3c; 
    cursor: pointer; 
    padding: 0; 
    font-size: 0.8rem; 
}

.btn-delete-comment:hover { 
    color: #c0392b; 
    text-decoration: underline; 
}

.replies-container { 
    margin-left: 38px; 
    margin-top: 8px; 
    padding-left: 10px; 
    border-left: 2px solid #e0e0e0; 
}

.reply-item { 
    margin-bottom: 8px; 
    font-size: 0.9rem; 
    opacity: 0.95; 
}

.reply-input-area { 
    margin-left: 38px; 
    margin-top: 8px; 
    margin-bottom: 10px; 
    display: flex; 
    align-items: center; 
    gap: 5px; 
}

.reply-arrow { 
    color: #999; 
    font-size: 1.2rem; 
    margin-right: 2px; 
}

.reply-input { 
    flex: 1; 
    padding: 6px 12px; 
    border: 1px solid #ddd; 
    border-radius: 20px; 
    font-size: 0.85rem; 
    background-color: #fcfcfc; 
}

.btn-reply-send { 
    background-color: var(--soft-green); 
    color: white; 
    border: none; 
    width: 30px; 
    height: 30px; 
    border-radius: 50%; 
    cursor: pointer; 
    display: flex; 
    align-items: center; 
    justify-content: center; 
    font-size: 0.8rem; 
}

.comment-user-avatar.sm { 
    width: 24px; 
    height: 24px; 
    min-width: 24px; 
    font-size: 0.7rem; 
}

.section-title { 
    display: flex; 
    align-items: center; 
    justify-content: center; 
    gap: 0.5rem; 
    color: var(--dark-green); 
    font-size: 1.5rem; 
    margin-bottom: 1rem; 
}

.community-header-buttons { 
    display: flex; 
    justify-content: center; 
    align-items: center; 
    gap: 1rem; 
    margin-top: 0.5rem; 
}

.community-header-buttons .btn { 
    display: inline-flex; 
    align-items: center; 
    justify-content: center; 
    gap: 0.5rem; 
    padding: 0.6rem 1.8rem; 
    height: 45px; 
    line-height: 1; 
    font-weight: 600; 
    border-radius: 25px; 
    color: var(--white); 
    border: none; 
    cursor: pointer; 
    transition: all 0.3s; 
}

.dropdown { 
    position: relative; 
}

.dropdown-menu { 
    display: none; 
    position: absolute; 
    top: 110%; 
    left: 0; 
    background-color: var(--white); 
    border: 1px solid var(--light-gray); 
    border-radius: 8px; 
    box-shadow: var(--shadow); 
    padding: 0.5rem 0; 
    min-width: 180px; 
    z-index: 10; 
}

.dropdown-menu a { 
    display: block; 
    padding: 0.5rem 1rem; 
    color: var(--text-black); 
    text-decoration: none; 
    transition: background 0.2s; 
}

.dropdown-menu a:hover { 
    background-color: var(--light-cream); 
}

.badge-kesehatan { 
    background-color: #54ff9b; 
    color: white; 
}

.badge-perawatan { 
    background-color: #3498db; 
    color: white; 
}

.badge-nutrisi { 
    background-color: #e67e22; 
    color: white; 
}

.badge-perilaku { 
    background-color: #9b59b6; 
    color: white; 
}

.badge-adopsi { 
    background-color: #e84393; 
    color: white; 
}

.badge-tips { 
    background-color: #f1c40f; 
    color: #333; 
}

.community-section { 
    text-align: left; 
    align-items: flex-start; 
}

.community-layout { 
    display: flex; 
    flex-direction: column; 
    align-items: center; 
}

.post-card { 
    position: relative; 
    border-radius: 15px; 
    padding: 1.5rem; 
    margin-bottom: 20px; 
    box-shadow: 0 2px 10px rgba(0,0,0,0.05); 
    border: 1px solid #eee; 
}

.community-buttons .btn-primary { 
    background-color: var(--soft-green); 
    color: var(--white); 
}

.post-content { 
    display: flex; 
    gap: 20px; 
    margin-bottom: 15px; 
    align-items: flex-start; 
    flex-wrap: wrap; 
}

.text-content { 
    flex: 2; 
    min-width: 250px; 
}

.text-content p { 
    text-align: justify; 
    margin-top: 10px; 
}

.post-image-container { 
    flex: 1; 
    min-width: 200px; 
    max-width: 300px; 
    max-height: 300px; 
    overflow: hidden; 
    border-radius: 8px; 
}

.post-image { 
    width: 100%; 
    height: 100%; 
    object-fit: cover; 
}

.post-stat-clickable { 
    cursor: pointer; 
    margin-right: 15px; 
    font-weight: 600; 
}

.comment-section { 
    margin-top: 15px; 
    background-color: #fcfcfc; 
    padding: 15px; 
    border-radius: 10px; 
    border: 1px solid #f0f0f0; 
}

.comment-user-avatar { 
    width: 30px; 
    height: 30px; 
    min-width: 30px; 
    border-radius: 50%; 
    background-color: #d0d0d0; 
    display: flex; 
    align-items: center; 
    justify-content: center; 
    font-weight: 600; 
    font-size: 0.8rem; 
    color: #333;
}

.comment-input-area.main-input { 
    display: flex; 
    gap: 10px; 
    padding-top: 10px; 
    border-top: 1px solid #eee; 
    margin-top: 10px;
}

.comment-input { 
    flex-grow: 1; 
    padding: 10px 15px; 
    border-radius: 20px; 
    border: 1px solid #ccc; 
}

.btn-comment-send { 
    background-color: var(--soft-green); 
    color: white; 
    border: none; 
    padding: 8px 20px; 
    border-radius: 20px; 
    cursor: pointer; 
    font-weight: 600;
}

.comment-item { 
    display: flex; 
    align-items: flex-start; 
    gap: 10px; 
    margin-bottom: 5px; 
}

.comment-content-wrapper { 
    width: 100%; 
}

.popup { 
    position: fixed; 
    inset: 0; 
    background: rgba(0, 0, 0, 0.4); 
    display: flex; 
    justify-content: center; 
    align-items: center; 
    z-index: 1000; 
}

.popup__content { 
    background: white; 
    padding: 25px; 
    border-radius: 15px; 
    width: 500px; 
}

.form-group { 
    margin-bottom: 15px; 
    display: flex; 
    flex-direction: column; 
    gap: 5px; 
}

.form-group input, .form-group select, .form-group textarea { 
    padding: 10px; 
    border: 1px solid #ddd; 
    border-radius: 5px; 
}

.modal-buttons { 
    display: flex; 
    justify-content: space-between; 
    margin-top: 20px; 
}

.btn-posting { 
    background-color: var(--soft-green); 
    color: white; 
    padding: 10px 20px; 
    border: none; 
    border-radius: 5px; 
    cursor: pointer; 
}

.btn-batal { 
    background-color: #ccc; 
    color: #333; 
    padding: 10px 20px; 
    border: none; 
    border-radius: 5px; 
    cursor: pointer; 
}

.heart-icon {
  font-size: 1.1rem;
  transition: transform 0.2s ease, color 0.2s ease;
  margin-right: 6px;
  font-style: normal; /* Memastikan emoji tidak miring */
}

.heart-icon.liked { 
  color: red; 
  transform: scale(1.3); 
}

.heart-pop {
  position: absolute;
  top: 80%;
  left: 174px; 
  font-size: 1.2rem;
  color: #e74c3c;
  animation: pop-up 0.6s ease forwards;
  font-style: normal;
}

/* Style untuk tombol Share */
.share-area {
    margin-left: 15px; /* Jarak dari tombol Like */
    transition: transform 0.2s;
    display: inline-flex;
    align-items: center;
    gap: 5px;
}

.share-icon {
    font-size: 1.1rem;
}

/* Efek saat diklik/hover */
.share-area:hover {
    color: #3498db; /* Warna biru saat dihover */
    transform: scale(1.1); /* Sedikit membesar */
}

/* Update .post-stat agar jaraknya pas */
.post-stat {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: #555;
    font-weight: 600;
    font-size: 0.9rem;
}

.delete-modal {
    text-align: center;
    width: 400px;
    padding: 30px 20px;
}

.delete-icon {
    font-size: 3rem;
    margin-bottom: 10px;
}

.delete-content h3 {
    margin-bottom: 10px;
    color: #333;
}

.delete-content p {
    color: #666;
    margin-bottom: 25px;
    font-size: 0.95rem;
}

.delete-buttons {
    display: flex;
    justify-content: center;
    gap: 15px;
}

.btn-danger {
    background-color: #e74c3c;
    color: white;
    padding: 10px 25px;
    border: none;
    border-radius: 8px;
    font-weight: bold;
    cursor: pointer;
    transition: 0.2s;
}

.btn-danger:hover {
    background-color: #c0392b;
}

/* Container Footer: Memisahkan Kiri dan Kanan */
.post-footer {
    display: flex;
    justify-content: space-between; /* Kiri dan Kanan terpisah jauh */
    align-items: center;
    margin-top: 15px;
    padding-top: 10px;
    border-top: 1px solid #f0f0f0; /* Garis tipis pemisah konten dan footer */
}

/* Bagian Kiri (Like, Komen, Share) */
.footer-left {
    display: flex;
    align-items: center;
    gap: 15px; /* Jarak antar item */
}

/* Bagian Kanan (Edit, Hapus) */
.footer-right {
    display: flex;
    gap: 10px;
}

@keyframes pop-up {
  0% {
    opacity: 0;
    transform: scale(0.3) translateY(0);
  }
  50% {
    opacity: 1;
    transform: scale(1.5) translateY(-10px);
  }
  100% {
    opacity: 0;
    transform: scale(0.8) translateY(-25px);
  }
}
</style>