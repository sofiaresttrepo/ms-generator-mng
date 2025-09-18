const VehicleGenerator = require('./bin/domain/vehicle/VehicleGenerator');

console.log('🧪 Testing VehicleGenerator directly...');

const generator = VehicleGenerator();
console.log('✅ Generator instance created:', !!generator);

console.log('📊 Initial status:', generator.getGenerationStatus());

console.log('🚀 Starting generation...');
const startResult = generator.startGeneration();
console.log('🎯 Start result:', startResult);

console.log('📊 Status after start:', generator.getGenerationStatus());

setTimeout(() => {
  console.log('📊 Status after 2 seconds:', generator.getGenerationStatus());
  
  console.log('⏹️  Stopping generation...');
  const stopResult = generator.stopGeneration();
  console.log('🎯 Stop result:', stopResult);
  
  console.log('📊 Final status:', generator.getGenerationStatus());
  process.exit(0);
}, 2000);
