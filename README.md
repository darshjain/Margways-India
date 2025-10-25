# Margways India - Road Contractor Tracking System

A comprehensive web application for tracking road infrastructure, contractor performance, and user feedback across India. Built with modern technologies and featuring advanced error handling, logging, and Mapbox integration.

## 🚀 Features

### Core Functionality
- **Interactive Map View**: Mapbox-powered map with road visualization and selection
- **Road Management**: Complete road information including status, type, and contractor details
- **Contractor Tracking**: Detailed contractor profiles with performance metrics
- **Project Management**: Track project progress, milestones, and budgets
- **User Reviews**: Public users can rate and comment on roads
- **Analytics Dashboard**: Comprehensive insights and performance metrics

### Advanced Features
- **Real-time Error Handling**: Comprehensive error management with user-friendly notifications
- **Comprehensive Logging**: Winston-based logging system with multiple transports
- **Security**: JWT authentication, rate limiting, and input validation
- **Responsive Design**: Mobile-first design with Tailwind CSS
- **Offline Support**: Graceful handling of network issues
- **Performance Monitoring**: Built-in performance tracking and optimization

## 🛠 Technology Stack

### Backend
- **Node.js** with **Express.js**
- **TypeScript** for type safety
- **MongoDB** with **Mongoose** ODM
- **Winston** for comprehensive logging
- **JWT** for authentication
- **Helmet** for security headers
- **Rate Limiting** for API protection
- **Joi** for input validation

### Frontend
- **React 18** with **TypeScript**
- **React Router** for navigation
- **Mapbox GL JS** for advanced mapping
- **Tailwind CSS** for styling
- **Axios** for API communication
- **Lucide React** for icons
- **Context API** for state management

### External Services
- **Mapbox** for mapping services
- **Google Maps API** for satellite imagery (optional)

## 📁 Project Structure

```
margways-india/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── contexts/       # Context providers
│   │   ├── types/          # TypeScript types
│   │   └── utils/          # Utility functions
│   └── package.json
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── models/         # MongoDB models
│   │   ├── routes/         # API routes
│   │   ├── utils/          # Utility functions
│   │   └── index.ts        # Server entry point
│   └── package.json
├── logs/                   # Application logs
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (v5 or higher)
- Mapbox account and access token

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd margways-india
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Environment Setup**
   
   Copy the environment example file:
   ```bash
   cp server/env.example server/.env
   ```
   
   Update the `.env` file with your configuration:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/margways-india
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   MAPBOX_ACCESS_TOKEN=your-mapbox-access-token
   GOOGLE_MAPS_API_KEY=your-google-maps-api-key
   CLIENT_URL=http://localhost:3000
   LOG_LEVEL=info
   ```

4. **Start MongoDB**
   ```bash
   mongod
   ```

5. **Run the application**
   ```bash
   npm run dev
   ```

   This will start both the backend server (port 5000) and frontend development server (port 3000).

## 📊 Database Schema

### Roads Collection
- Road identification and metadata
- Geographic coordinates and route information
- Current status and contractor assignment
- Classification by type and location

### Contractors Collection
- Company and contact information
- Performance metrics and ratings
- Project history and specializations
- License and certification details

### Projects Collection
- Project details and timeline
- Budget and progress tracking
- Milestone management
- Contractor and road associations

### Users Collection
- User authentication and profile
- Role-based access control
- Personal information and preferences

### Reviews Collection
- User feedback and ratings
- Categorized reviews (Quality, Safety, etc.)
- Helpfulness tracking
- Road and user associations

## 🔧 API Endpoints

### Roads
- `GET /api/roads` - Get all roads
- `GET /api/roads/:roadId` - Get road details
- `GET /api/roads/location/:state/:district` - Get roads by location
- `POST /api/roads` - Create new road (admin)
- `PUT /api/roads/:roadId` - Update road (admin)

### Contractors
- `GET /api/contractors` - Get all contractors
- `GET /api/contractors/:contractorId` - Get contractor details
- `GET /api/contractors/:contractorId/metrics` - Get performance metrics
- `POST /api/contractors` - Create contractor (admin)
- `PUT /api/contractors/:contractorId` - Update contractor (admin)

### Projects
- `GET /api/projects` - Get all projects
- `GET /api/projects/:projectId` - Get project details
- `GET /api/projects/road/:roadId` - Get projects by road
- `POST /api/projects` - Create project (admin)
- `PUT /api/projects/:projectId` - Update project (admin)

### Reviews
- `GET /api/reviews/road/:roadId` - Get road reviews
- `POST /api/reviews` - Create review (authenticated)
- `PUT /api/reviews/:reviewId` - Update review (owner)
- `DELETE /api/reviews/:reviewId` - Delete review (owner)
- `POST /api/reviews/:reviewId/helpful` - Mark as helpful

### Analytics
- `GET /api/analytics/dashboard` - Get dashboard data
- `GET /api/analytics/performance` - Get performance metrics
- `GET /api/analytics/geographic` - Get geographic insights

### External Data
- `GET /api/external/traffic/:roadId` - Get traffic conditions
- `GET /api/external/satellite/:lat/:lng` - Get satellite imagery
- `GET /api/external/government/:state` - Get government data
- `GET /api/external/quality-assessment/:roadId` - Get quality assessment
- `GET /api/external/environmental/:roadId` - Get environmental data

## 🎨 User Interface

### Map View
- Interactive Mapbox-powered map
- Color-coded road status visualization
- Click-to-select road functionality
- Detailed popup information
- Responsive sidebar with road details

### Dashboard
- Overview statistics and metrics
- Visual charts and progress indicators
- Recent activity feeds
- Quick navigation to key features

### Analytics
- Comprehensive performance metrics
- Geographic distribution analysis
- Contractor performance comparison
- Trend analysis and insights

### User Features
- User registration and authentication
- Road rating and review system
- Profile management
- Review filtering and sorting

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Rate Limiting**: API request rate limiting
- **Input Validation**: Comprehensive input validation with Joi
- **Security Headers**: Helmet.js for security headers
- **Error Handling**: Secure error handling without information leakage
- **CORS Protection**: Configured CORS for secure cross-origin requests

## 📝 Logging and Monitoring

### Logging Levels
- **Error**: Application errors and exceptions
- **Warn**: Warning conditions and security events
- **Info**: General application flow and business logic
- **Debug**: Detailed debugging information
- **HTTP**: API request/response logging

### Log Files
- `logs/error.log` - Error-level logs
- `logs/combined.log` - All logs combined
- `logs/api.log` - API request logs
- `logs/exceptions.log` - Uncaught exceptions
- `logs/rejections.log` - Unhandled promise rejections

### Monitoring Features
- Health check endpoint (`/api/health`)
- Performance metrics tracking
- Database connection monitoring
- Memory usage tracking
- Uptime monitoring

## 🚀 Deployment

### Production Setup

1. **Environment Configuration**
   ```bash
   NODE_ENV=production
   MONGODB_URI=mongodb://your-production-mongodb-uri
   JWT_SECRET=your-production-jwt-secret
   MAPBOX_ACCESS_TOKEN=your-production-mapbox-token
   ```

2. **Build the Application**
   ```bash
   npm run build
   ```

3. **Start Production Server**
   ```bash
   npm start
   ```

### Docker Deployment (Optional)
```dockerfile
# Dockerfile example
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation and API reference

## 🔮 Future Enhancements

- Real-time notifications
- Mobile application
- Advanced analytics and reporting
- Integration with government databases
- Machine learning for predictive maintenance
- IoT sensor integration
- Advanced mapping features (3D visualization)
- Multi-language support

---

**Built with ❤️ for India's road infrastructure development**
