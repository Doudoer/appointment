-- SCRIPT DE ACTUALIZACIÓN E INTEGRACIÓN DE NÓMINA EN MI_APP_ASTRO_DB
-- OBJETIVO: Integrar las tablas de nomina_db en mi_app_astro_db usando prefijos para evitar conflictos.

USE `mi_app_astro_db`;

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;

-- --------------------------------------------------------
-- 1. CREACIÓN DE TABLAS CON PREFIJO 'payroll_'
-- --------------------------------------------------------

-- Tabla de configuración de nómina
CREATE TABLE IF NOT EXISTS `payroll_configuracion` (
  `clave` varchar(50) NOT NULL,
  `valor` varchar(255) NOT NULL,
  PRIMARY KEY (`clave`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de tipos de empleado
CREATE TABLE IF NOT EXISTS `payroll_tipo_empleado` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de empleados (personal de producción)
CREATE TABLE IF NOT EXISTS `payroll_empleados` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `apellido` varchar(100) NOT NULL,
  `cedula` varchar(20) DEFAULT NULL,
  `tipo_empleado_id` int(11) NOT NULL,
  `salario_base_usd` decimal(10,2) DEFAULT 0.00,
  `activo` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `cedula` (`cedula`),
  KEY `tipo_empleado_id` (`tipo_empleado_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de productos/operaciones de nómina
CREATE TABLE IF NOT EXISTS `payroll_productos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ref` varchar(30) NOT NULL,
  `descripcion` varchar(255) NOT NULL,
  `precio_usd` decimal(10,4) NOT NULL,
  `categoria` enum('PRODUCCION','EXTRA','DEDUCCION','SEMANA','OTROS','ESMECHE') DEFAULT 'PRODUCCION',
  `activo` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de relación Tipo Empleado - Productos autorizados
CREATE TABLE IF NOT EXISTS `payroll_tipo_empleado_productos` (
  `tipo_empleado_id` int(11) NOT NULL,
  `producto_id` int(11) NOT NULL,
  PRIMARY KEY (`tipo_empleado_id`,`producto_id`),
  KEY `producto_id` (`producto_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de períodos de nómina
CREATE TABLE IF NOT EXISTS `payroll_periodos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) DEFAULT NULL,
  `fecha_inicio` date NOT NULL,
  `fecha_fin` date NOT NULL,
  `tasa_bcv` decimal(10,4) NOT NULL DEFAULT 1.0000,
  `cerrado` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de producción detallada
CREATE TABLE IF NOT EXISTS `payroll_produccion_detalle` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `periodo_id` int(11) NOT NULL,
  `empleado_id` int(11) NOT NULL,
  `producto_id` int(11) NOT NULL,
  `cantidad` decimal(10,2) NOT NULL DEFAULT 0.00,
  `precio_usd` decimal(10,4) NOT NULL,
  `total_usd` decimal(10,4) GENERATED ALWAYS AS (`cantidad` * `precio_usd`) STORED,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `periodo_id` (`periodo_id`),
  KEY `empleado_id` (`empleado_id`),
  KEY `producto_id` (`producto_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de adelantos y pagos parciales
CREATE TABLE IF NOT EXISTS `payroll_adelantos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `periodo_id` int(11) NOT NULL,
  `empleado_id` int(11) NOT NULL,
  `tipo` enum('ADELANTO','EFECTIVO','AHORRO','PENDIENTE') NOT NULL DEFAULT 'ADELANTO',
  `monto_usd` decimal(10,2) NOT NULL,
  `fecha` date NOT NULL,
  `nota` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `periodo_id` (`periodo_id`),
  KEY `empleado_id` (`empleado_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 2. VISTAS DE RESUMEN (Modificadas con prefijos)
-- --------------------------------------------------------

CREATE OR REPLACE VIEW `v_payroll_resumen` AS 
SELECT 
    `p`.`id` AS `periodo_id`, 
    `p`.`nombre` AS `periodo_nombre`, 
    `p`.`fecha_inicio` AS `fecha_inicio`, 
    `p`.`fecha_fin` AS `fecha_fin`, 
    `p`.`tasa_bcv` AS `tasa_bcv`, 
    `e`.`id` AS `empleado_id`, 
    concat(`e`.`nombre`,' ',`e`.`apellido`) AS `empleado_nombre`, 
    `te`.`nombre` AS `tipo_empleado`, 
    coalesce(`pd`.`total_produccion_usd`,0) AS `total_produccion_usd`, 
    coalesce(`pd`.`total_produccion_usd`,0) * `p`.`tasa_bcv` AS `total_produccion_bs`, 
    coalesce(`a`.`total_adelantos`,0) AS `total_adelantos`, 
    coalesce(`a`.`total_efectivo`,0) AS `total_efectivo`, 
    coalesce(`a`.`total_ahorro`,0) AS `total_ahorro`, 
    coalesce(`a`.`total_pendiente`,0) AS `total_pendiente`, 
    coalesce(`pd`.`total_produccion_usd`,0) - coalesce(`pd`.`total_deducciones_productos`,0) - coalesce(`a`.`total_adelantos`,0) - coalesce(`a`.`total_efectivo`,0) - coalesce(`a`.`total_ahorro`,0) - coalesce(`a`.`total_pendiente`,0) AS `total_neto_usd`, 
    (coalesce(`pd`.`total_produccion_usd`,0) - coalesce(`pd`.`total_deducciones_productos`,0) - coalesce(`a`.`total_adelantos`,0) - coalesce(`a`.`total_efectivo`,0) - coalesce(`a`.`total_ahorro`,0) - coalesce(`a`.`total_pendiente`,0)) * `p`.`tasa_bcv` AS `total_neto_bs` 
FROM ((((`payroll_periodos` `p` 
    JOIN `payroll_empleados` `e`) 
    JOIN `payroll_tipo_empleado` `te` ON(`e`.`tipo_empleado_id` = `te`.`id`)) 
    LEFT JOIN (SELECT pd.`periodo_id`, pd.`empleado_id`, SUM(CASE WHEN pr.`categoria` = 'DEDUCCION' THEN 0 ELSE pd.`total_usd` END) AS `total_produccion_usd`, SUM(CASE WHEN pr.`categoria` = 'DEDUCCION' THEN -pd.`total_usd` ELSE 0 END) AS `total_deducciones_productos` FROM `payroll_produccion_detalle` pd JOIN `payroll_productos` pr ON pr.`id` = pd.`producto_id` GROUP BY pd.`periodo_id`, pd.`empleado_id`) `pd` ON(`pd`.`periodo_id` = `p`.`id` AND `pd`.`empleado_id` = `e`.`id`)) 
    LEFT JOIN (SELECT `periodo_id`, `empleado_id`, SUM(CASE WHEN `tipo` = 'ADELANTO' THEN `monto_usd` ELSE 0 END) AS `total_adelantos`, SUM(CASE WHEN `tipo` = 'EFECTIVO' THEN `monto_usd` ELSE 0 END) AS `total_efectivo`, SUM(CASE WHEN `tipo` = 'AHORRO' THEN `monto_usd` ELSE 0 END) AS `total_ahorro`, SUM(CASE WHEN `tipo` = 'PENDIENTE' THEN `monto_usd` ELSE 0 END) AS `total_pendiente` FROM `payroll_adelantos` GROUP BY `periodo_id`, `empleado_id`) `a` ON(`a`.`periodo_id` = `p`.`id` AND `a`.`empleado_id` = `e`.`id`)) 
WHERE `e`.`activo` = 1 
GROUP BY `p`.`id`, `e`.`id`;

-- --------------------------------------------------------
-- 3. CONSTRICCIONES (Foreign Keys)
-- --------------------------------------------------------

ALTER TABLE `payroll_empleados`
  ADD CONSTRAINT `payroll_empleados_ibfk_1` FOREIGN KEY (`tipo_empleado_id`) REFERENCES `payroll_tipo_empleado` (`id`);

ALTER TABLE `payroll_produccion_detalle`
  ADD CONSTRAINT `payroll_produccion_detalle_ibfk_1` FOREIGN KEY (`periodo_id`) REFERENCES `payroll_periodos` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `payroll_produccion_detalle_ibfk_2` FOREIGN KEY (`empleado_id`) REFERENCES `payroll_empleados` (`id`),
  ADD CONSTRAINT `payroll_produccion_detalle_ibfk_3` FOREIGN KEY (`producto_id`) REFERENCES `payroll_productos` (`id`);

ALTER TABLE `payroll_adelantos`
  ADD CONSTRAINT `payroll_adelantos_ibfk_1` FOREIGN KEY (`periodo_id`) REFERENCES `payroll_periodos` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `payroll_adelantos_ibfk_2` FOREIGN KEY (`empleado_id`) REFERENCES `payroll_empleados` (`id`);

ALTER TABLE `payroll_tipo_empleado_productos`
  ADD CONSTRAINT `payroll_tipo_empleado_productos_ibfk_1` FOREIGN KEY (`tipo_empleado_id`) REFERENCES `payroll_tipo_empleado` (`id`),
  ADD CONSTRAINT `payroll_tipo_empleado_productos_ibfk_2` FOREIGN KEY (`producto_id`) REFERENCES `payroll_productos` (`id`);

COMMIT;
