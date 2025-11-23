// meong-id-backend/index.js

const fastify = require('fastify')({ 
  logger: true,
  bodyLimit: 30 * 1024 * 1024 // Izinkan upload sampai 30MB
});
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();


// 🔥 Perbaikan: Tambahkan impor untuk path dan fs
const path = require('path');
const fs = require('fs');

// Tentukan lokasi folder secara absolut
const uploadDir = path.join(__dirname, 'uploads', 'images');

// Cek apakah folder sudah ada, jika belum, buat foldernya
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log('✅ Folder uploads/images berhasil dibuat otomatis!');
}


// --- 1. SETUP & PLUGINS ---
fastify.register(require('@fastify/cors'), {
  origin: 'http://localhost:5173', // Sesuaikan dengan port frontend-mu
  credentials: true,

  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
});

fastify.register(require('@fastify/jwt'), {
  secret: 'kunci_rahasia_meong_id_12345' // Ganti string ini saat produksi
});

// Middleware untuk proteksi rute (Cek apakah user sudah login)
fastify.decorate("authenticate", async function (request, reply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.code(401).send({ message: 'Akses ditolak, silakan login' });
  }
});

//tambahan untuk upload file
fastify.register(require('@fastify/multipart'), {
  limits: {
    fileSize: 5 * 1024 * 1024, // Contoh batas 5MB
  }
});

//tambahan untuk akses file statis (gambar upload)
fastify.register(require('@fastify/static'), {
    root: path.join(__dirname, 'uploads/images'), // Folder tempat file disimpan
    prefix: '/uploads/images', 
    decorateReply: false
});

// --- 2. RUTE AUTENTIKASI (User) ---

// Register
fastify.post('/register', async (request, reply) => {
  const { name, email, password } = request.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  try {
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword }
    });
    return { message: 'Registrasi berhasil', user: { id: user.id, name: user.name } };
  } catch (e) {
    reply.code(400).send({ message: 'Email sudah terdaftar' });
  }
});

// Login
fastify.post('/login', async (request, reply) => {
  const { email, password } = request.body;
  const user = await prisma.user.findUnique({ where: { email } });
  
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return reply.code(401).send({ message: 'Email atau password salah' });
  }
  
  const token = fastify.jwt.sign({ id: user.id, role: user.role });
  return { 
    message: 'Login berhasil', 
    token, 
    user: { id: user.id, name: user.name, email: user.email, role: user.role } 
  };
});

// Cek Profil (Butuh Login)
fastify.get('/me', { onRequest: [fastify.authenticate] }, async (req) => {
  return await prisma.user.findUnique({ 
    where: { id: req.user.id },
    select: { id: true, name: true, email: true, role: true, phone: true, avatar: true }
  });
});

// Update Profil (Butuh Login)
fastify.put('/me', { onRequest: [fastify.authenticate] }, async (req) => {
  const { name, email, phone, avatar } = req.body; // Tambahkan avatar
  
  return await prisma.user.update({
    where: { id: req.user.id },
    data: { 
      name, 
      email, 
      phone, 
      avatar // Simpan string base64 gambar ke database
    }
  });
});


// --- 3. RUTE ARTIKEL (LENGKAP CRUD + UPLOAD GAMBAR) ---

// Ambil Semua Artikel (Dari Database)
fastify.get('/articles', async () => {
  return await prisma.article.findMany({
    orderBy: { createdAt: 'desc' }
  });
});


// Ambil Detail Artikel Dari Database
fastify.get('/articles/:id', async (req, reply) => {
  const id = Number(req.params.id);

  const article = await prisma.article.findUnique({
    where: { id }
  });

  if (!article) {
    return reply.code(404).send({ message: "Artikel tidak ditemukan" });
  }

  return article;
});


// --- 4. RUTE ADOPSI ---

// Ambil Daftar Kucing Tersedia
fastify.get('/adoptions', async (req) => {
  const { search, race, age, location } = req.query; // Ambil parameter query
  const where = { status: 'AVAILABLE' };
  
  // 1. Filter Search (mencari berdasarkan nama atau deskripsi)
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { description: { contains: search } },
    ];
  }

  // 2. Filter Race
  if (race) {
    where.race = race;
  }
  
  // 3. Filter Age
  if (age) {
    where.age = age;
  }

  // 4. Filter Location
  if (location) {
    where.location = location;
  }

  return await prisma.adoptionListing.findMany({
    where: where,
    orderBy: { createdAt: 'desc' },
    include: { owner: { select: { name: true, phone: true } } }
  });
});

// Daftarkan Kucing Baru (Butuh Login)
fastify.post('/adoptions', { onRequest: [fastify.authenticate] }, async (req, reply) => {
 // 🔥 PERUBAHAN: Gunakan req.parts() untuk mengurai multipart stream
  const parts = req.parts();
  // Cek dan simpan file gambar (jika ada)
  let imageURL = null;
  const adoptionData = {};

  // Asumsi field gambar bernama 'imageFile'
  for await (const part of parts) {
    if (part.type === 'file') {
      // Ini adalah file
      const originalFilename = part.filename;
      const ext = path.extname(originalFilename);
      const newFilename = `${Date.now()}-${req.user.id}${ext}`;
      const filePath = path.join(__dirname, 'uploads', 'images', newFilename);
      
      // Simpan file ke disk
      await fs.promises.writeFile(filePath, await part.toBuffer());
      imageURL = `/uploads/images/${newFilename}`;
      
    } else {
      // Ini adalah field data (name, description, race, dll.)
      adoptionData[part.fieldname] = part.value;
    }
  }

  // HARUS MENGGUNAKAN adoptionData
  const { name, description, race, age, gender, location } = adoptionData;

  if (!name) {
    return reply.code(400).send({ message: 'Nama kucing diperlukan.' });
  }

  return await prisma.adoptionListing.create({
    data: {
      name, description, race, age, gender, location, 
      image: imageURL, // Simpan URL gambar yang baru
      ownerId: req.user.id
    }
  });
});

// Lamar Adopsi (Butuh Login)
fastify.post('/adoptions/:id/apply', { onRequest: [fastify.authenticate] }, async (req) => {
  const { message } = req.body;
  const listingId = Number(req.params.id);

  // Cek apakah listing ada
  const listing = await prisma.adoptionListing.findUnique({ where: { id: listingId } });
  if (!listing) throw new Error('Listing tidak ditemukan');

  return await prisma.adoptionApplication.create({
    data: {
      message,
      listingId,
      applicantId: req.user.id
    }
  });
});


// --- 5. RUTE LAPOR KUCING HILANG ---

// Lihat Daftar Kucing Hilang
fastify.get('/lost-cats', async (req) => {
  const { search, location } = req.query;
  const where = { status: 'LOST' };

  // 1. Filter Search (mencari berdasarkan nama atau deskripsi)
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { description: { contains: search } },
    ];
  }

  // 2. Filter Location
  if (location) {
    where.location = location;
  }

  return await prisma.lostCatReport.findMany({
    where: where,
    orderBy: { createdAt: 'desc' },
    include: { reporter: { select: { name: true } } }
  });
});

// Buat Laporan (Butuh Login)
fastify.post('/lost-cats', { onRequest: [fastify.authenticate] }, async (req, reply) => {
    // 🔥 Gunakan req.parts() untuk mengurai multipart stream
    const parts = req.parts(); 
    
    let imageURL = null;
    const reportData = {}; // Objek untuk menyimpan field data

    // Loop melalui setiap bagian (part) dari form
    for await (const part of parts) {
        if (part.type === 'file') {
            // Ini adalah file gambar
            const originalFilename = part.filename;
            const ext = path.extname(originalFilename);
            const newFilename = `${Date.now()}-${req.user.id}${ext}`;
            const filePath = path.join(__dirname, 'uploads', 'images', newFilename);
            
            // Simpan file ke disk
            await fs.promises.writeFile(filePath, await part.toBuffer());
            imageURL = `/uploads/images/${newFilename}`;
            
        } else {
            // Ini adalah field data (name, description, location, contact)
            reportData[part.fieldname] = part.value;
        }
    }
    
    const { name, description, location, contact, lastSeen } = reportData;

    // Pastikan data penting ada
    if (!name || !location || !contact) {
        return reply.code(400).send({ message: 'Nama, lokasi, dan kontak harus diisi.' });
    }

    return await prisma.lostCatReport.create({
        data: {
            name, description, location, contact, 
            lastSeen: lastSeen ? new Date(lastSeen) : null, // Jika ada field lastSeen
            image: imageURL,
            reporterId: req.user.id
        }
    });
});



// --- RUTE KOMUNITAS (FORUM) ---

// 1. GET POSTS (LENGKAP)
fastify.get('/posts', async (req) => {
    // Logika Manual: Cek apakah user sedang login atau tidak (Soft Auth)
    // Tujuannya agar kita tahu apakah user ini me-like postingan atau belum
    let currentUserId = null;
    try {
        const authHeader = req.headers.authorization;
        if (authHeader) {
            const token = authHeader.split(' ')[1];
            const decoded = fastify.jwt.verify(token);
            currentUserId = decoded.id;
        }
    } catch (e) { } // Abaikan error jika token invalid/tidak ada (anggap guest)

    const posts = await prisma.post.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
            author: { select: { name: true } },
            likes: true, // ambil data like untuk di hitung
            comments: {
                where: { parentId: null }, // Ambil hanya komentar induk
                orderBy: { createdAt: 'asc' },
                include: {
                    author: { select: { name: true } },
                    children: { // Ambil balasan
                        include: { author: { select: { name: true } } },
                        orderBy: { createdAt: 'asc' }
                    }
                }
            }
        }
    });

    // Mapping data agar formatnya rapi untuk Frontend
    return posts.map(p => {
        // Cek apakah user yang login ada di daftar likes
        const isLikedByMe = currentUserId ? p.likes.some(l => l.userId === currentUserId) : false;

        return {
            id: p.id,
            judul: p.title,
            isi: p.content,
            kategori: p.category,
            foto: p.image,
            tanggal: new Date(p.createdAt).toLocaleDateString("id-ID"),
            user: p.author ? p.author.name : "Anonim",
            avatar: p.author ? p.author.name.charAt(0).toUpperCase() : "?",
            authorId: p.authorId, // Penting untuk tombol Edit/Hapus

            // Info Like
            suka: p.likes.length,
            disukai: isLikedByMe,

            // Info Komentar & Balasan
            comments: p.comments.map(c => ({
                id: c.id,
                text: c.content,
                user: c.author ? c.author.name : "Anonim",
                userId: c.authorId,
                replies: c.children.map(child => ({
                    id: child.id,
                    text: child.content,
                    user: child.author ? child.author.name : "Anonim",
                    userId: child.authorId
                }))
            }))
        };
    });
});

// 2. CREATE POST
fastify.post('/posts', { onRequest: [fastify.authenticate] }, async (req, reply) => {
    // ambil data dari frontend
    const { judul, isi, foto, kategori } = req.body;
    try {
        const newPost = await prisma.post.create({
            data: {
                title: judul, content: isi, image: foto, category: kategori,
                authorId: req.user.id
            }
        });
        return { message: 'Berhasil', post: newPost };
    } catch (err) {
        fastify.log.error(err);
        reply.code(500).send({ message: 'Gagal posting: ' + err.message });
    }
});

// 3. EDIT POST (PUT) 
fastify.put('/posts/:id', { onRequest: [fastify.authenticate] }, async (req, reply) => {
    const postId = Number(req.params.id);
    const { judul, isi, kategori, foto } = req.body;
    const userId = req.user.id;

    try {
        const post = await prisma.post.findUnique({ where: { id: postId } });
        if (!post) return reply.code(404).send({ message: 'Post tidak ditemukan' });
        if (post.authorId !== userId) return reply.code(403).send({ message: 'Bukan milikmu!' });

        const updatedPost = await prisma.post.update({
            where: { id: postId },
            data: {
                title: judul, content: isi, category: kategori,
                // Update foto hanya jika user upload foto baru, jika tidak biarkan yang lama
                image: foto || post.image
            }
        });
        return { message: 'Post berhasil diupdate', post: updatedPost };
    } catch (err) {
        fastify.log.error(err);
        reply.code(500).send({ message: 'Gagal update post' });
    }
});

// 4. DELETE POST (HAPUS) 
fastify.delete('/posts/:id', { onRequest: [fastify.authenticate] }, async (req, reply) => {
    const postId = Number(req.params.id);
    const userId = req.user.id;

    try {
        const post = await prisma.post.findUnique({ where: { id: postId } });
        if (!post) return reply.code(404).send({ message: 'Post tidak ditemukan' });
        if (post.authorId !== userId) return reply.code(403).send({ message: 'Bukan milikmu!' });

        await prisma.post.delete({ where: { id: postId } });
        return { message: 'Post berhasil dihapus' };
    } catch (err) {
        fastify.log.error(err);
        reply.code(500).send({ message: 'Gagal menghapus post' });
    }
});

// 5. COMMENTS ROUTES
fastify.post('/posts/:id/comments', { onRequest: [fastify.authenticate] }, async (req) => {
    const { text, parentId } = req.body;
    return await prisma.comment.create({
        data: {
            content: text, postId: Number(req.params.id), authorId: req.user.id,
            parentId: parentId ? Number(parentId) : null
        }
    });
});

fastify.delete('/comments/:id', { onRequest: [fastify.authenticate] }, async (req, reply) => {
    const commentId = Number(req.params.id);
    const userId = req.user.id;
    try {
        const comment = await prisma.comment.findUnique({ where: { id: commentId } });
        if (!comment) return reply.code(404).send({ message: 'Komentar tidak ditemukan' });
        if (comment.authorId !== userId) return reply.code(403).send({ message: 'Dilarang hapus' });

        await prisma.comment.delete({ where: { id: commentId } });
        return { message: 'Terhapus' };
    } catch (err) { reply.code(500).send({ message: 'Gagal hapus komentar' }); }
});

// TOGGLE LIKE (Like / Unlike)
fastify.post('/posts/:id/like', { onRequest: [fastify.authenticate] }, async (req, reply) => {
    const postId = Number(req.params.id);
    const userId = req.user.id;

    try {
        // 1. Cek apakah Post ada
        const post = await prisma.post.findUnique({ where: { id: postId } });
        if (!post) return reply.code(404).send({ message: 'Post tidak ditemukan' });

        // 2. Cek apakah User sudah pernah like post ini
        const existingLike = await prisma.like.findUnique({
            where: {
                postId_userId: { postId, userId } // Kunci unik gabungan
            }
        });

        if (existingLike) {
            // JIKA SUDAH ADA -> HAPUS (UNLIKE)
            await prisma.like.delete({
                where: { id: existingLike.id }
            });
            return { message: 'Unliked', status: false }; // Status false = tidak dilike
        } else {
            // JIKA BELUM ADA -> BUAT (LIKE)
            await prisma.like.create({
                data: { postId, userId }
            });
            return { message: 'Liked', status: true }; // Status true = dilike
        }

    } catch (err) {
        fastify.log.error(err);
        reply.code(500).send({ message: 'Gagal memproses like' });
    }
});






// --- RUTE CAMPAIGN (SHELTER) ---

// 1. Ambil Semua Kampanye
fastify.get('/campaigns', async () => {
  return await prisma.campaign.findMany({
    orderBy: { createdAt: 'desc' }
  });
});

// 2. Ambil Detail Kampanye (berdasarkan ID atau Slug)
fastify.get('/campaigns/:id', async (req) => {
  const id = Number(req.params.id);
  return await prisma.campaign.findUnique({
    where: { id },
    include: { 
      _count: { select: { donations: true } } // Hitung jumlah donatur
    }
  });
});

// UPDATE RUTE POST /donations
fastify.post('/donations', async (req, reply) => {
  const { amount, paymentMethod, message, donorId, campaignId } = req.body; // Ada campaignId

  // ... (validasi amount & method) ...

  try {
    // 1. Simpan Donasi
    const newDonation = await prisma.donation.create({
      data: {
        amount: Number(amount),
        paymentMethod,
        message,
        donorId: donorId || null,
        campaignId: Number(campaignId), // Hubungkan ke kampanye
        status: 'SUCCESS' // Anggap sukses dulu buat demo
      }
    });

    // 2. Update Total Terkumpul di Kampanye
    await prisma.campaign.update({
      where: { id: Number(campaignId) },
      data: {
        collected: { increment: Number(amount) } // Tambah otomatis
      }
    });
    
    return { message: 'Donasi berhasil!', donation: newDonation };
  } catch (err) {
    // ... error handling ...
  }
});

// --- JALANKAN SERVER ---
const start = async () => {
  try {
    await fastify.listen({ port: 3000 });
    console.log('Server Meong.id berjalan di http://localhost:3000');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();