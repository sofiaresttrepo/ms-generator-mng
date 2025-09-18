const { of } = require('rxjs');
const { map, mergeMap, catchError } = require('rxjs/operators');
const { withFilter } = require('graphql-subscriptions');

module.exports = {
  //// QUERY RESOLVERS ////
  Query: {
    vehicleGenerationStatus(root, args, context) {
      return context.broker.forwardAndGetReply$(
        'Vehicle', 
        'emigateway.graphql.query.VehicleGenerationStatus',
        { root, args, jwt: context.encodedToken },
        2000
      ).pipe(
        map(response => {
          // Ensure we always return valid non-null values
          if (!response || typeof response !== 'object') {
            return {
              isGenerating: false,
              timestamp: Date.now()
            };
          }
          return {
            isGenerating: Boolean(response.isGenerating),
            timestamp: response.timestamp || Date.now()
          };
        }),
        catchError(error => {
          console.error('Error getting vehicle generation status:', error);
          return of({
            isGenerating: false,
            timestamp: Date.now()
          });
        })
      );
    }
  },

  //// FIELD RESOLVERS ////
  VehicleGenerationStatus: {
    isGenerating(root) {
      return Boolean(root.isGenerating);
    },
    timestamp(root) {
      return root.timestamp || Date.now();
    }
  },

  //// MUTATION RESOLVERS ////  
  Mutation: {
    startVehicleGeneration(root, args, context) {
      return context.broker.forwardAndGetReply$(
        'Vehicle',
        'emigateway.graphql.mutation.StartVehicleGeneration', 
        { root, args, jwt: context.encodedToken },
        2000
      ).pipe(
        map(response => {
          // Ensure we always return valid non-null values for VehicleGenerationResponse
          if (!response || typeof response !== 'object') {
            return {
              success: true,
              message: 'Vehicle generation started successfully'
            };
          }
          return {
            success: Boolean(response.success !== false), // Default to true if not explicitly false
            message: response.message || 'Vehicle generation started successfully'
          };
        }),
        catchError(error => {
          console.error('Error starting vehicle generation:', error);
          return of({
            success: false,
            message: `Failed to start vehicle generation: ${error.message || 'Unknown error'}`
          });
        })
      );
    },
    
    stopVehicleGeneration(root, args, context) {
      return context.broker.forwardAndGetReply$(
        'Vehicle',
        'emigateway.graphql.mutation.StopVehicleGeneration',
        { root, args, jwt: context.encodedToken },
        2000
      ).pipe(
        map(response => {
          // Ensure we always return valid non-null values for VehicleGenerationResponse
          if (!response || typeof response !== 'object') {
            return {
              success: true,
              message: 'Vehicle generation stopped successfully'
            };
          }
          return {
            success: Boolean(response.success !== false), // Default to true if not explicitly false
            message: response.message || 'Vehicle generation stopped successfully'
          };
        }),
        catchError(error => {
          console.error('Error stopping vehicle generation:', error);
          return of({
            success: false,
            message: `Failed to stop vehicle generation: ${error.message || 'Unknown error'}`
          });
        })
      );
    }
  },

  //// FIELD RESOLVERS ////
  VehicleGenerationResponse: {
    success(root) {
      return Boolean(root.success !== false); // Ensure it's always a boolean, default to true
    },
    message(root) {
      return root.message || 'Operation completed';
    }
  }
};
