import prisma from '../config/prisma.js';

export const getUserProfile = async (req, res) => {
  try {
    const { username } = req.params;
    
    const user = await prisma.users.findUnique({
      where: { username }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Use count API to get statistics
    const followerCount = await prisma.user_follows.count({
      where: { following_id: user.id }
    });

    const followingCount = await prisma.user_follows.count({
      where: { follower_id: user.id }
    });

    const artworkCount = await prisma.artworks.count({
      where: { artist_id: user.id } // Only artists will have this > 0 usually
    });

    // The Java side expects `Role.name()` so it's a string like "ARTIST"
    // Prisma model `role` is already a VarChar(255) string
    const response = {
      username: user.username,
      name: user.name,
      role: user.role, // Assuming role is a string in DB
      status: user.status,
      bio: user.bio,
      profilePictureUrl: user.profile_picture_url,
      followerCount: Number(followerCount), // Convert BigInt to Number for JSON (if small enough)
      followingCount: Number(followingCount),
      artworkCount: Number(artworkCount)
    };

    res.json(response);
  } catch (error) {
    console.error('getUserProfile error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    // In Java: userService.updateProfile(userDetails.getUsername(), request);
    const username = req.user.username; 
    const { name, bio, profilePictureUrl } = req.body;

    const dataToUpdate = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (bio !== undefined) dataToUpdate.bio = bio;
    if (profilePictureUrl !== undefined) dataToUpdate.profile_picture_url = profilePictureUrl;

    await prisma.users.update({
      where: { username },
      data: dataToUpdate
    });

    res.status(200).send(); // Java returns ResponseEntity.ok().build() which is empty 200 OK
  } catch (error) {
    console.error('updateProfile error:', error);
    res.status(500).json({ error: error.message });
  }
};
