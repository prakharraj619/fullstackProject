import prisma from '../config/prisma.js';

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

export const toggleFollow = async (req, res) => {
  try {
    const follower = req.user;
    const { username } = req.params;

    const following = await prisma.users.findUnique({
      where: { username }
    });

    if (!following) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (follower.id === following.id) {
      return res.status(400).json({ error: 'You cannot follow yourself' });
    }

    const existingFollow = await prisma.user_follows.findUnique({
      where: {
        follower_id_following_id: {
          follower_id: follower.id,
          following_id: following.id
        }
      }
    });

    if (existingFollow) {
      await prisma.user_follows.delete({
        where: { id: existingFollow.id }
      });
    } else {
      await prisma.user_follows.create({
        data: {
          follower_id: follower.id,
          following_id: following.id,
          created_at: new Date()
        }
      });
    }

    res.json({ message: "Follow status toggled" });
  } catch (error) {
    console.error('toggleFollow error:', error);
    res.status(400).json({ error: error.message });
  }
};

export const checkFollowStatus = async (req, res) => {
  try {
    const follower = req.user;
    const { username } = req.params;

    const following = await prisma.users.findUnique({
      where: { username }
    });

    if (!following) {
      return res.status(404).json({ isFollowing: false });
    }

    const count = await prisma.user_follows.count({
      where: {
        follower_id: follower.id,
        following_id: following.id
      }
    });

    res.json({ isFollowing: count > 0 });
  } catch (error) {
    console.error('checkFollowStatus error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const toggleSaveArtwork = async (req, res) => {
  try {
    const user = req.user;
    const { artworkId } = req.params;

    // The artworkId might come as string, we need to handle it since DB uses BigInt
    // But prisma can usually cast strings to BigInt if formatted right, or we manually cast it
    const id = BigInt(artworkId);

    const artwork = await prisma.artworks.findUnique({
      where: { id }
    });

    if (!artwork) {
      return res.status(404).json({ error: 'Artwork not found' });
    }

    const existingSave = await prisma.saved_artworks.findUnique({
      where: {
        user_id_artwork_id: {
          user_id: user.id,
          artwork_id: id
        }
      }
    });

    if (existingSave) {
      await prisma.saved_artworks.delete({
        where: { id: existingSave.id }
      });
    } else {
      await prisma.saved_artworks.create({
        data: {
          user_id: user.id,
          artwork_id: id,
          saved_at: new Date()
        }
      });
    }

    res.json({ message: "Save status toggled" });
  } catch (error) {
    console.error('toggleSaveArtwork error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const checkSavedStatus = async (req, res) => {
  try {
    const user = req.user;
    const id = BigInt(req.params.artworkId);

    const artwork = await prisma.artworks.findUnique({
      where: { id }
    });

    if (!artwork) {
      return res.status(404).json({ isSaved: false });
    }

    const count = await prisma.saved_artworks.count({
      where: {
        user_id: user.id,
        artwork_id: id
      }
    });

    res.json({ isSaved: count > 0 });
  } catch (error) {
    console.error('checkSavedStatus error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const getSavedArtworks = async (req, res) => {
  try {
    const user = req.user;
    const page = parseInt(req.query.page) || 0;
    const size = parseInt(req.query.size) || 10;

    const userSaves = await prisma.saved_artworks.findMany({
      where: { user_id: user.id },
      skip: page * size,
      take: size,
      orderBy: { saved_at: 'desc' },
      include: {
        artworks: {
          include: { users: true }
        }
      }
    });

    const totalElements = await prisma.saved_artworks.count({
      where: { user_id: user.id }
    });
    const totalPages = Math.ceil(totalElements / size);

    const mappedArtworks = userSaves.map(save => mapToResponse(save.artworks));

    res.json({
      content: mappedArtworks,
      pageable: { pageNumber: page, pageSize: size },
      totalPages,
      totalElements,
      last: page >= totalPages - 1,
      size,
      number: page,
      numberOfElements: mappedArtworks.length,
      first: page === 0,
      empty: mappedArtworks.length === 0
    });
  } catch (error) {
    console.error('getSavedArtworks error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const getArtistActivities = async (req, res) => {
  try {
    const artist = req.user;
    const activities = [];

    // Get followers
    const follows = await prisma.user_follows.findMany({
      where: { following_id: artist.id },
      include: {
        users_user_follows_follower_idTousers: true // The follower
      }
    });

    for (let follow of follows) {
      const followerUser = follow.users_user_follows_follower_idTousers;
      activities.push({
        type: "FOLLOW",
        actorUsername: followerUser.username,
        actorProfileUrl: followerUser.profile_picture_url,
        targetName: "you",
        timestamp: follow.created_at
      });
    }

    // Get saves of this artist's artworks
    // We can do this efficiently by querying saved_artworks where artwork.artist_id === artist.id
    const saves = await prisma.saved_artworks.findMany({
      where: {
        artworks: {
          artist_id: artist.id
        }
      },
      include: {
        users: true, // the one who saved
        artworks: true // the artwork saved
      }
    });

    for (let save of saves) {
      // Don't notify if the artist saved their own artwork
      if (save.user_id !== artist.id) {
        activities.push({
          type: "SAVE",
          actorUsername: save.users.username,
          actorProfileUrl: save.users.profile_picture_url,
          targetName: save.artworks.title,
          targetImageUrl: save.artworks.image_url,
          timestamp: save.saved_at
        });
      }
    }

    // Sort descending by timestamp
    activities.sort((a, b) => b.timestamp - a.timestamp);

    res.json(activities);
  } catch (error) {
    console.error('getArtistActivities error:', error);
    res.status(500).json({ error: error.message });
  }
};
