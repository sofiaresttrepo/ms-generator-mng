"use strict";

const { of, throwError } = require("rxjs");
const { mergeMap, catchError, map } = require('rxjs/operators');

const { CqrsResponseHelper } = require('@nebulae/backend-node-tools').cqrs;
const { ConsoleLogger } = require('@nebulae/backend-node-tools').log;
const { CustomError, INTERNAL_SERVER_ERROR_CODE, PERMISSION_DENIED } = require("@nebulae/backend-node-tools").error;

const VehicleGenerator = require("./VehicleGenerator");

const READ_ROLES = ["VEHICLE_GENERATOR_READ"];
const WRITE_ROLES = ["VEHICLE_GENERATOR_WRITE"];
const REQUIRED_ATTRIBUTES = [];

/**
 * Singleton instance
 * @type { VehicleCRUD }
 */
let instance;

class VehicleCRUD {
  constructor() {
    // Usar la instancia singleton del VehicleGenerator
    this.vehicleGenerator = VehicleGenerator();
    ConsoleLogger.i(`VehicleCRUD: Initialized with VehicleGenerator singleton`);
  }

  /**     
   * Generates and returns an object that defines the CQRS request handlers.
   * 
   * The map is a relationship of: AGGREGATE_TYPE VS { MESSAGE_TYPE VS  { fn: rxjsFunction, instance: invoker_instance } }
   */
  generateRequestProcessorMap() {
    return {
      'Vehicle': {
        "emigateway.graphql.mutation.StartVehicleGeneration": { 
          fn: instance.startVehicleGeneration$, 
          instance, 
          jwtValidation: {} // Desactivar validación JWT para desarrollo
        },
        "emigateway.graphql.mutation.StopVehicleGeneration": { 
          fn: instance.stopVehicleGeneration$, 
          instance, 
          jwtValidation: {} // Desactivar validación JWT para desarrollo
        },
        "emigateway.graphql.query.VehicleGenerationStatus": { 
          fn: instance.getVehicleGenerationStatus$, 
          instance, 
          jwtValidation: {} // Desactivar validación JWT para desarrollo
        }
      }
    }
  };

  /**
   * Inicia la generación de vehículos
   * Comando: start-generation
   */
  startVehicleGeneration$({ args }, authToken) {
    try {
      ConsoleLogger.i(`VehicleCRUD.startVehicleGeneration: User ${authToken?.preferred_username || 'unknown'} starting vehicle generation`);
      ConsoleLogger.d(`VehicleCRUD.startVehicleGeneration: Args received:`, args);
      ConsoleLogger.d(`VehicleCRUD.startVehicleGeneration: VehicleGenerator instance:`, !!this.vehicleGenerator);
      
      const result = this.vehicleGenerator.startGeneration();
      ConsoleLogger.i(`VehicleCRUD.startVehicleGeneration: Generator returned:`, result);
      
      return of(result).pipe(
        mergeMap(response => {
          ConsoleLogger.i(`VehicleCRUD.startVehicleGeneration: Building success response for:`, response);
          return CqrsResponseHelper.buildSuccessResponse$(response);
        }),
        catchError(err => {
          ConsoleLogger.e(`VehicleCRUD.startVehicleGeneration: Error`, err);
          return CqrsResponseHelper.handleError$(err);
        })
      );
    } catch (error) {
      ConsoleLogger.e(`VehicleCRUD.startVehicleGeneration: Unexpected error`, error);
      return throwError(new CustomError('VEHICLE_GENERATION_START_ERROR', 'Error starting vehicle generation', INTERNAL_SERVER_ERROR_CODE, error));
    }
  }

  /**
   * Detiene la generación de vehículos
   * Comando: stop-generation
   */
  stopVehicleGeneration$({ args }, authToken) {
    try {
      ConsoleLogger.i(`VehicleCRUD.stopVehicleGeneration: User ${authToken.preferred_username} stopping vehicle generation`);
      
      const result = this.vehicleGenerator.stopGeneration();
      
      return of(result).pipe(
        mergeMap(response => CqrsResponseHelper.buildSuccessResponse$(response)),
        catchError(err => {
          ConsoleLogger.e(`VehicleCRUD.stopVehicleGeneration: Error`, err);
          return CqrsResponseHelper.handleError$(err);
        })
      );
    } catch (error) {
      ConsoleLogger.e(`VehicleCRUD.stopVehicleGeneration: Unexpected error`, error);
      return throwError(new CustomError('VEHICLE_GENERATION_STOP_ERROR', 'Error stopping vehicle generation', INTERNAL_SERVER_ERROR_CODE, error));
    }
  }

  /**
   * Obtiene el estado actual de la generación de vehículos
   */
  getVehicleGenerationStatus$({ args }, authToken) {
    try {
      ConsoleLogger.d(`VehicleCRUD.getVehicleGenerationStatus: User ${authToken.preferred_username} requesting status`);
      
      const status = this.vehicleGenerator.getGenerationStatus();
      
      return of(status).pipe(
        mergeMap(response => CqrsResponseHelper.buildSuccessResponse$(response)),
        catchError(err => {
          ConsoleLogger.e(`VehicleCRUD.getVehicleGenerationStatus: Error`, err);
          return CqrsResponseHelper.handleError$(err);
        })
      );
    } catch (error) {
      ConsoleLogger.e(`VehicleCRUD.getVehicleGenerationStatus: Unexpected error`, error);
      return throwError(new CustomError('VEHICLE_GENERATION_STATUS_ERROR', 'Error getting vehicle generation status', INTERNAL_SERVER_ERROR_CODE, error));
    }
  }
}

/**
 * @returns {VehicleCRUD}
 */
module.exports = () => {
  if (!instance) {
    instance = new VehicleCRUD();
    ConsoleLogger.i(`${instance.constructor.name} Singleton created`);
  }
  return instance;
};
