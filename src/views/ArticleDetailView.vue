<template>
  <main class="article-detail">
    
    <div v-if="article" class="detail-container">
      <!-- Gambar -->
      <div class="image-wrapper">
        <img :src="article.image" alt="Article Image" class="article-image" />
      </div>

      <!-- Judul -->
      <h1 class="article-title">{{ article.title }}</h1>

      <!-- Meta -->
      <p class="article-meta">
        {{ article.date }} • {{ article.readTime }}
      </p>

      <!-- Isi konten -->
      <p class="article-content">
        {{ article.content }}
      </p>

      <!-- Sumber -->
      <p class="article-source">Sumber: {{ article.source }}</p>

      <!-- Tombol kembali -->
      <RouterLink to="/articles" class="back-link">
        ← Kembali ke Artikel
      </RouterLink>
    </div>

    <!-- Loading -->
    <p v-else style="text-align:center; font-size:1.1rem; margin-top:2rem;">
      Memuat artikel...
    </p>

  </main>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRoute, RouterLink } from "vue-router";

const route = useRoute();
const article = ref(null);

onMounted(async () => {
  const res = await fetch(`http://localhost:3000/articles/${route.params.id}`);
  article.value = await res.json();
});
</script>

<style scoped>
.article-detail {
  background-color: #f3efe5;
  min-height: 100vh;
  padding: 3rem 1rem;
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

.detail-container {
  max-width: 600px;
  width: 100%;
  background: #fdfaf5;
  padding: 2rem;
  border-radius: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  text-align: center;
}

.image-wrapper {
  display: flex;
  justify-content: center;
  margin-bottom: 1.5rem;
}

.article-image {
  width: 180px;
  height: 180px;
  border-radius: 50%;
  object-fit: cover;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.1);
}

.article-title {
  font-size: 1.6rem;
  font-weight: 800;
  color: #222;
  margin-bottom: 0.5rem;
}

.article-meta {
  color: #777;
  font-size: 0.9rem;
  margin-bottom: 1.5rem;
}

.article-content {
  color: #444;
  font-size: 1rem;
  line-height: 1.6;
  text-align: justify;
  margin-bottom: 1.5rem;
}

.article-source {
  font-size: 0.85rem;
  color: #666;
  font-style: italic;
  margin-bottom: 2rem;
}

.back-link {
  display: inline-block;
  text-decoration: none;
  color: #fff;
  background-color: #a9c47f;
  padding: 0.6rem 1.2rem;
  border-radius: 8px;
  font-weight: 600;
  transition: background 0.3s ease;
}

.back-link:hover {
  background-color: #90ad6a;
}
</style>
