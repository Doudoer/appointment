-- Update script for strict payroll reconstruction
USE mi_app_astro_db;

-- 1. Table for employee aliases
CREATE TABLE IF NOT EXISTS `payroll_empleado_aliases` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `empleado_id` int(11) NOT NULL,
  `alias` varchar(120) NOT NULL,
  `alias_normalizado` varchar(120) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `alias_normalizado` (`alias_normalizado`),
  KEY `empleado_id` (`empleado_id`),
  CONSTRAINT `payroll_empleado_aliases_ibfk_1` FOREIGN KEY (`empleado_id`) REFERENCES `payroll_empleados` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Table for dynamic product-role mapping (Configuration)
CREATE TABLE IF NOT EXISTS `payroll_tipo_empleado_productos` (
  `tipo_empleado_id` int(11) NOT NULL,
  `producto_id` int(11) NOT NULL,
  PRIMARY KEY (`tipo_empleado_id`,`producto_id`),
  KEY `producto_id` (`producto_id`),
  CONSTRAINT `payroll_tipo_empleado_productos_ibfk_1` FOREIGN KEY (`tipo_empleado_id`) REFERENCES `payroll_tipo_empleado` (`id`),
  CONSTRAINT `payroll_tipo_empleado_productos_ibfk_2` FOREIGN KEY (`producto_id`) REFERENCES `payroll_productos` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Table for general configuration
CREATE TABLE IF NOT EXISTS `payroll_configuracion` (
  `clave` varchar(50) NOT NULL,
  `valor` varchar(255) NOT NULL,
  PRIMARY KEY (`clave`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Initialize configuration
INSERT IGNORE INTO `payroll_configuracion` (`clave`, `valor`) VALUES
('nombre_empresa', 'MI EMPRESA DE CONFECCIONES'),
('tasa_bcv_default', '350.37');

-- Seed mapping for COSTURERO (id 1) and other common ones if tables are empty
-- This part is optional but helps start with a pre-configured system
