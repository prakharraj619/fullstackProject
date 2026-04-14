import prisma from '../config/prisma.js';
import { uploadImage } from '../services/cloudinary.service.js';

// Reusable mapper to match Java's mapToResponse
const mapToResponse = (artwork) => ({
  id: Number(artwork.id),
  artistName: artwork.users.username,
  artistProfileUrl: artwork.users.profile_picture_url,
  title: artwork.title,
  medium: artwork.medium,
  description: artwork.description,
  imageUrl: artwork.image_url,
  price: artwork.price ? Number(artwork.price) : null,
  isForSale: artwork.is_for_sale,
  createdAt: artwork.created_at
});

export const createArtwork = async (req, res) => {
  try {
    const artist = req.user;
    // Java endpoint has: @RequestPart("artwork") ArtworkRequest request, @RequestPart(value = "image", required = false) MultipartFile file
    // The frontend sends formData with 'artwork' (JSON string) and 'image' (file blob).
    let requestData;
    // Check if the frontend sent the metadata as an explicit multipart Blob file
    if (req.files && req.files['artwork']) {
      const jsonBuffer = req.files['artwork'][0].buffer;
      requestData = JSON.parse(jsonBuffer.toString('utf-8'));
    } else if (req.body.artwork) {
      requestData = typeof req.body.artwork === 'string' ? JSON.parse(req.body.artwork) : req.body.artwork;
    } else {
      // Fallback in case they send fields not nested in 'artwork' JSON string
      requestData = req.body;
    }

    let imageUrl = requestData.imageUrl || null;
    const uploadedImage = req.files && req.files['image'] ? req.files['image'][0] : req.file;

    if (uploadedImage) {
      imageUrl = await uploadImage(uploadedImage.buffer);
    }

    if (!imageUrl) {
        return res.status(400).json({ message: "Image is required" });
    }

    const newArtwork = await prisma.artworks.create({
      data: {
        title: requestData.title,
        medium: requestData.medium || null,
        description: requestData.description || null,
        image_url: imageUrl,
        price: requestData.price ? Number(requestData.price) : null,
        is_for_sale: requestData.isForSale === true || requestData.isForSale === 'true',
        artist_id: artist.id,
        created_at: new Date(),
        updated_at: new Date()
      },
      include: {
        users: true
      }
    });

    res.json(mapToResponse(newArtwork));
  } catch (error) {
    console.error('createArtwork error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const getArtworkFeed = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 0;
    const size = parseInt(req.query.size) || 10;

    // Prisma pagination: skip = page * size, take = size
    const artworks = await prisma.artworks.findMany({
      skip: page * size,
      take: size,
      orderBy: { created_at: 'desc' },
      include: { users: true }
    });

    const totalElements = await prisma.artworks.count();
    const totalPages = Math.ceil(totalElements / size);

    // Mimicking Spring Data Page<T> format somewhat. Usually Spring returns { content: [...], totalElements, totalPages, number: page, size: size }
    res.json({
      content: artworks.map(mapToResponse),
      pageable: {
        pageNumber: page,
        pageSize: size
      },
      totalPages,
      totalElements,
      last: page >= totalPages - 1,
      size,
      number: page,
      numberOfElements: artworks.length,
      first: page === 0,
      empty: artworks.length === 0
    });
  } catch (error) {
    console.error('getArtworkFeed error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const getArtistPortfolio = async (req, res) => {
  try {
    const { username } = req.params;
    const page = parseInt(req.query.page) || 0;
    const size = parseInt(req.query.size) || 10;

    const artist = await prisma.users.findUnique({
      where: { username }
    });

    if (!artist) {
      return res.status(404).json({ message: 'Artist not found' });
    }

    const artworks = await prisma.artworks.findMany({
      where: { artist_id: artist.id },
      skip: page * size,
      take: size,
      orderBy: { created_at: 'desc' },
      include: { users: true }
    });

    const totalElements = await prisma.artworks.count({
      where: { artist_id: artist.id },
    });
    const totalPages = Math.ceil(totalElements / size);

    // Spring Data Page<T> format
    res.json({
      content: artworks.map(mapToResponse),
      pageable: { pageNumber: page, pageSize: size },
      totalPages,
      totalElements,
      last: page >= totalPages - 1,
      size,
      number: page,
      numberOfElements: artworks.length,
      first: page === 0,
      empty: artworks.length === 0
    });
  } catch (error) {
    console.error('getArtistPortfolio error:', error);
    res.status(500).json({ error: error.message });
  }
};
