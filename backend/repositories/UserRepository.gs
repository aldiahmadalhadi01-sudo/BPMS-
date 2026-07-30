/**
 * Body & Paint Management System (BPMS) - User Repository
 * 
 * Manages user accounts, credentials, role assignments, technician skills,
 * and user session state in MASTER_USER and MASTER_ROLE sheets.
 * Extends BaseRepository with domain-specific User/Role operations.
 * 
 * @module UserRepository
 */

const UserRepository = (function () {
  'use strict';

  // Instantiate Base Repositories for MASTER_USER and MASTER_ROLE using RepositoryConstants TTL
  const masterUserSheet = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.MASTER_USER : 'MASTER_USER';
  const masterRoleSheet = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.MASTER_ROLE : 'MASTER_ROLE';

  const userRepo = BaseRepository.create(masterUserSheet, 'userId', {
    cacheTtlSeconds: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.CACHE_TTL.MASTER_DATA : 3600
  });

  const roleRepo = BaseRepository.create(masterRoleSheet, 'roleId', {
    cacheTtlSeconds: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.CACHE_TTL.MASTER_DATA : 3600
  });

  /**
   * Finds a user by unique username (case-insensitive).
   * 
   * @param {string} username - Target username.
   * @returns {Object|null} User record or null if not found.
   */
  function findByUsername(username) {
    if (!username || typeof username !== 'string') return null;
    const cleanUsername = username.trim().toLowerCase();
    return userRepo.findOne(user => {
      return user.username && String(user.username).trim().toLowerCase() === cleanUsername;
    });
  }

  /**
   * Finds a user by email address (case-insensitive).
   * 
   * @param {string} email - Target email.
   * @returns {Object|null} User record or null if not found.
   */
  function findByEmail(email) {
    if (!email || typeof email !== 'string') return null;
    const cleanEmail = email.trim().toLowerCase();
    return userRepo.findOne(user => {
      return user.email && String(user.email).trim().toLowerCase() === cleanEmail;
    });
  }

  /**
   * Finds a user by either username OR email address.
   * Useful for unified login forms.
   * 
   * @param {string} identifier - Username or Email address.
   * @returns {Object|null} User record or null.
   */
  function findByIdentifier(identifier) {
    if (!identifier) return null;
    return findByUsername(identifier) || findByEmail(identifier);
  }

  /**
   * Retrieves all active workshop technicians, painters, or panel beaters.
   * 
   * @param {string} [roleCode] - Specific role filter (e.g., 'TECHNICIAN', 'PAINTER', 'QC_INSPECTOR').
   * @param {string} [skill] - Optional process skill specialization.
   * @returns {Array<Object>} List of matching active users.
   */
  function findTechnicians(roleCode, skill) {
    return userRepo.readAll().filter(user => {
      if (user.isDeleted === true || user.status === 'INACTIVE') return false;
      
      const userRole = user.roleCode || user.role;
      let matchesRole = true;
      if (roleCode) {
        matchesRole = String(userRole).toUpperCase() === String(roleCode).toUpperCase();
      } else {
        const techRoles = ['TECHNICIAN', 'PAINTER', 'PANEL_BEATER', 'QC_INSPECTOR', 'WORKSHOP_LEAD'];
        matchesRole = techRoles.indexOf(String(userRole).toUpperCase()) !== -1;
      }

      let matchesSkill = true;
      if (skill && user.specialization) {
        matchesSkill = String(user.specialization).toLowerCase().includes(String(skill).toLowerCase());
      }

      return matchesRole && matchesSkill;
    });
  }

  /**
   * Retrieves all active roles defined in MASTER_ROLE.
   * 
   * @returns {Array<Object>}
   */
  function getRoles() {
    return roleRepo.readAll().filter(r => r.isDeleted !== true && r.status !== 'INACTIVE');
  }

  /**
   * Finds a specific role definition by role code.
   * 
   * @param {string} roleCode - Target role code string (e.g. 'SERVICE_ADVISOR').
   * @returns {Object|null} Role master record or null.
   */
  function findRoleByCode(roleCode) {
    if (!roleCode) return null;
    const cleanCode = String(roleCode).trim().toUpperCase();
    return roleRepo.findOne(r => String(r.roleCode).toUpperCase() === cleanCode);
  }

  /**
   * Verifies plain text password against stored hashed password.
   * 
   * @param {Object} user - User record object.
   * @param {string} plainPassword - Input plain text password.
   * @returns {boolean} True if password matches hash.
   */
  function verifyCredentials(user, plainPassword) {
    if (!user || !user.passwordHash || !plainPassword) return false;
    const salt = user.passwordSalt || 'BPMS_SALT';
    return Utils.verifyPassword(plainPassword, user.passwordHash, salt);
  }

  /**
   * Updates user's password hash and salt safely.
   * 
   * @param {string} userId - Target user ID.
   * @param {string} newPassword - New plain password string.
   * @returns {Object|null} Updated user record.
   */
  function updatePassword(userId, newPassword) {
    if (!userId || !newPassword) return null;
    const salt = Utils.generateRequestId().replace('req-', 'salt_');
    const passwordHash = Utils.hashPassword(newPassword, salt);
    
    const updated = userRepo.update(userId, {
      passwordHash: passwordHash,
      passwordSalt: salt,
      mustChangePassword: false,
      updatedAt: Utils.formatIsoDate()
    });

    if (updated && typeof AuditRepository !== 'undefined' && AuditRepository.log) {
      AuditRepository.log({
        userId: userId,
        module: 'USER_MANAGEMENT',
        action: 'UPDATE_PASSWORD',
        status: 'SUCCESS',
        remarks: 'User password updated successfully'
      });
    }

    return updated;
  }

  /**
   * Records user's last login timestamp.
   * 
   * @param {string} userId - Target user ID.
   * @returns {Object|null}
   */
  function updateLastLogin(userId) {
    if (!userId) return null;
    return userRepo.update(userId, {
      lastLoginAt: Utils.formatIsoDate()
    });
  }

  /**
   * Registers or creates a new user account with hashed password.
   * 
   * @param {Object} userData - User record payload.
   * @returns {Object} Newly created user record (excluding sensitive password hash).
   */
  function createUser(userData) {
    const data = Utils.deepClone(userData || {});
    if (data.password) {
      const salt = Utils.generateRequestId().replace('req-', 'salt_');
      data.passwordSalt = salt;
      data.passwordHash = Utils.hashPassword(data.password, salt);
      delete data.password;
    }
    data.status = data.status || 'ACTIVE';
    data.isDeleted = false;

    const created = userRepo.save(data);
    const safeUser = Utils.deepClone(created);
    delete safeUser.passwordHash;
    delete safeUser.passwordSalt;

    if (typeof AuditRepository !== 'undefined' && AuditRepository.log) {
      AuditRepository.log({
        module: 'USER_MANAGEMENT',
        action: 'CREATE_USER',
        newValue: { userId: created.userId, username: created.username },
        status: 'SUCCESS'
      });
    }

    return safeUser;
  }

  return {
    // Base method delegations
    sheetName: userRepo.sheetName,
    primaryKey: userRepo.primaryKey,
    readAll: userRepo.readAll,
    findAll: userRepo.findAll,
    findWhere: userRepo.findWhere,
    findById: userRepo.findById,
    findOne: userRepo.findOne,
    exists: userRepo.exists,
    insert: userRepo.insert,
    save: createUser,
    update: userRepo.update,
    remove: userRepo.remove,
    delete: userRepo.remove,
    count: userRepo.count,
    clearCache: userRepo.clearCache,

    // Custom UserRepository Domain Methods
    findByUsername: findByUsername,
    findByEmail: findByEmail,
    findByIdentifier: findByIdentifier,
    findTechnicians: findTechnicians,
    getRoles: getRoles,
    findRoleByCode: findRoleByCode,
    verifyCredentials: verifyCredentials,
    updatePassword: updatePassword,
    updateLastLogin: updateLastLogin,
    createUser: createUser
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = UserRepository;
}
