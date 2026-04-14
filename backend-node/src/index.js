import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
// Load environment variables
dotenv.config();

// Patch BigInt serialization for JSON responses
BigInt.prototype.toJSON = function () {
    return this.toString(); // BigInt becomes a string in JSON
};

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Default route
app.get('/', (req, res) => {
    res.send('ArtTrident Node.js API');
});

// Attach routers here
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import artworkRoutes from './routes/artwork.routes.js';
import interactionRoutes from './routes/interaction.routes.js';

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/artworks', artworkRoutes);
app.use('/api/v1/interactions', interactionRoutes);

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
