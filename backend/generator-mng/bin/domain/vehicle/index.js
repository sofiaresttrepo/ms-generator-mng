"use strict";

const { empty } = require("rxjs");

const VehicleCRUD = require("./VehicleCRUD")();
const VehicleGenerator = require("./VehicleGenerator")();

module.exports = {
  /**
   * domain start workflow
   */
  start$: empty(),
  /**
   * start for syncing workflow
   * @returns {Observable}
   */
  startForSyncing$: empty(),
  /**
   * start for getting ready workflow
   * @returns {Observable}
   */
  startForGettingReady$: empty(),
  /**
   * Stop workflow
   * @returns {Observable}
   */
  stop$: empty(),
  /**
   * @returns {VehicleCRUD}
   */
  VehicleCRUD: VehicleCRUD,
  /**
   * CRUD request processors Map
   */
  cqrsRequestProcessorMap: VehicleCRUD.generateRequestProcessorMap(),
  /**
   * @returns {VehicleGenerator}
   */
  VehicleGenerator: VehicleGenerator
};
