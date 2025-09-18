"use strict";

const crypto = require('crypto');
const { Subject, interval, EMPTY } = require("rxjs");
const { takeUntil, map, tap, switchMap } = require('rxjs/operators');
const { ConsoleLogger } = require('@nebulae/backend-node-tools').log;
const { brokerFactory } = require("@nebulae/backend-node-tools").broker;

const broker = brokerFactory();

/**
 * Singleton instance
 * @type { VehicleGenerator }
 */
let instance;

class VehicleGenerator {
    constructor() {
        /**
         * Subject para controlar el inicio/parada de la generación
         * Utilizamos Subject para tener control manual sobre el flujo de eventos
         */
        this.generationControl$ = new Subject();
        
        /**
         * Subject para emitir comando de parada
         * takeUntil necesita un observable que emita cuando queremos detener el flujo
         */
        this.stopGeneration$ = new Subject();
        
        /**
         * Flag para tracking del estado de generación
         */
        this.isGenerating = false;
        
        // Configurar el flujo principal de generación
        this.setupGenerationFlow();
        
        ConsoleLogger.i('VehicleGenerator: Initialized with generation control flow');
    }

    /**
     * Configurar el flujo principal de generación usando RxJS
     * Este flujo utiliza interval(50) para emitir cada 50ms y takeUntil para control de parada
     */
    setupGenerationFlow() {
        this.generationControl$.pipe(
            // switchMap cancela el interval anterior si se inicia uno nuevo
            switchMap(shouldStart => 
                shouldStart ? 
                    // interval(50) emite un valor secuencial cada 50ms (0, 1, 2, 3...)
                    interval(50).pipe(
                        // map transforma cada emisión del interval en un objeto Vehicle aleatorio
                        map(() => this.generateRandomVehicle()),
                        // tap permite ejecutar efectos secundarios sin modificar el flujo
                        tap(vehicle => this.publishVehicleEvent(vehicle)),
                        // takeUntil detiene el flujo cuando stopGeneration$ emite un valor
                        takeUntil(this.stopGeneration$)
                    ) : 
                    EMPTY // No emite nada si shouldStart es false
            ),
            // Logging para debug - tap no modifica el flujo, solo ejecuta efectos secundarios
            tap(vehicle => ConsoleLogger.d(`VehicleGenerator: Generated vehicle with aid=${vehicle.aid}`))
        ).subscribe({
            error: (error) => {
                ConsoleLogger.e(`VehicleGenerator: Error in generation flow`, error);
                this.isGenerating = false;
            },
            complete: () => {
                ConsoleLogger.i('VehicleGenerator: Generation flow completed');
                this.isGenerating = false;
            }
        });
    }

    /**
     * Inicia la generación de vehículos
     * Emite true en el generationControl$ Subject
     */
    startGeneration() {
        ConsoleLogger.i(`VehicleGenerator.startGeneration: Called, current state: isGenerating=${this.isGenerating}`);
        
        if (this.isGenerating) {
            ConsoleLogger.w('VehicleGenerator: Generation already in progress');
            return { success: false, message: 'Generation already in progress' };
        }

        ConsoleLogger.i('VehicleGenerator: Starting vehicle generation (interval: 50ms)');
        this.isGenerating = true;
        
        // Emitir true activa el switchMap que inicia el interval(50)
        ConsoleLogger.i('VehicleGenerator: Emitting start signal to generationControl$');
        this.generationControl$.next(true);
        
        ConsoleLogger.i(`VehicleGenerator: Start signal emitted, new state: isGenerating=${this.isGenerating}`);
        return { success: true, message: 'Vehicle generation started' };
    }

    /**
     * Detiene la generación de vehículos
     * Emite en stopGeneration$ que es usado por takeUntil para terminar el flujo
     */
    stopGeneration() {
        if (!this.isGenerating) {
            ConsoleLogger.w('VehicleGenerator: No generation in progress to stop');
            return { success: false, message: 'No generation in progress' };
        }

        ConsoleLogger.i('VehicleGenerator: Stopping vehicle generation');
        
        // Emitir en stopGeneration$ activa takeUntil que termina el interval
        this.stopGeneration$.next(true);
        this.isGenerating = false;
        
        return { success: true, message: 'Vehicle generation stopped' };
    }

    /**
     * Genera un vehículo aleatorio con todas las propiedades requeridas
     * El aid se genera como hash predictivo de las propiedades
     */
    generateRandomVehicle() {
        const types = ['sedan', 'suv', 'truck', 'coupe', 'hatchback', 'convertible', 'wagon'];
        const powerSources = ['gasoline', 'diesel', 'electric', 'hybrid'];
        
        // Generar propiedades aleatorias
        const type = types[Math.floor(Math.random() * types.length)];
        const powerSource = powerSources[Math.floor(Math.random() * powerSources.length)];
        const hp = Math.floor(Math.random() * 400) + 100; // 100-500 HP
        const year = Math.floor(Math.random() * 30) + 1994; // 1994-2024
        const topSpeed = Math.floor(Math.random() * 100) + 120; // 120-220 km/h
        
        // Crear string de propiedades para hash predictivo
        const propertyString = `${type}-${powerSource}-${hp}-${year}-${topSpeed}`;
        
        // Generar aid como hash SHA-256 de las propiedades (predictivo)
        const aid = crypto.createHash('sha256').update(propertyString).digest('hex').substring(0, 16);
        
        const vehicle = {
            aid,
            type,
            powerSource,
            hp,
            year,
            topSpeed,
            timestamp: Date.now()
        };

        return vehicle;
    }

    /**
     * Publica el evento VehicleGenerated al tópico MQTT fleet/vehicles/generated
     * Estructura del evento según especificaciones week_4
     */
    async publishVehicleEvent(vehicle) {
        try {
            const event = {
                eventType: 'VehicleGenerated',
                eventTypeVersion: 1,
                aggregateType: 'Vehicle',
                aggregateId: vehicle.aid,
                data: vehicle,
                user: 'vehicle-generator-system',
                timestamp: vehicle.timestamp
            };

            // Publicar en el tópico MQTT especificado
            await broker.send$('fleet/vehicles/generated', 'VehicleGenerated', event).toPromise();
            
            ConsoleLogger.d(`VehicleGenerator: Published VehicleGenerated event for aid=${vehicle.aid}`);
        } catch (error) {
            ConsoleLogger.e(`VehicleGenerator: Error publishing vehicle event`, error);
        }
    }

    /**
     * Obtiene el estado actual de la generación
     */
    getGenerationStatus() {
        return {
            isGenerating: Boolean(this.isGenerating),
            timestamp: Date.now()
        };
    }
}

/**
 * @returns {VehicleGenerator}
 */
module.exports = () => {
    if (!instance) {
        instance = new VehicleGenerator();
        ConsoleLogger.i(`${instance.constructor.name} Singleton created`);
    }
    return instance;
};
