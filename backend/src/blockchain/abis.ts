// ABI fragments for common ERC20 functions
export const ERC20_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address) view returns (uint256)',
  'function transfer(address, uint256) returns (bool)',
  'function allowance(address, address) view returns (uint256)',
  'function approve(address, uint256) returns (bool)',
  'function transferFrom(address, address, uint256) returns (bool)',
  'event Transfer(address indexed from, address indexed to, uint256 value)',
  'event Approval(address indexed owner, address indexed spender, uint256 value)',
];

// FLEX Pool ABI (simplified)
export const FLEX_POOL_ABI = [
  'function deposit(uint256 amount) external',
  'function withdraw(uint256 shares) external',
  'function balanceOf(address) view returns (uint256)',
  'function totalAssets() view returns (uint256)',
  'function totalSupply() view returns (uint256)',
  'function convertToShares(uint256 assets) view returns (uint256)',
  'function convertToAssets(uint256 shares) view returns (uint256)',
  'event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)',
  'event Withdraw(address indexed sender, address indexed receiver, uint256 assets, uint256 shares)',
];

// TERM Pool ABI (simplified)
export const TERM_POOL_ABI = [
  'function deposit(uint256 amount) external',
  'function redeem() external',
  'function getPosition(address) view returns (uint256 principal, uint256 yield, uint256 maturity)',
  'function maturityDate() view returns (uint256)',
  'function totalDeposited() view returns (uint256)',
  'event Deposit(address indexed user, uint256 amount, uint256 shares)',
  'event Redeem(address indexed user, uint256 principal, uint256 yield)',
  'event MaturityReached(uint256 totalRepaid)',
];

// Treasury ABI (simplified)
export const TREASURY_ABI = [
  'function allocateToFlex(uint256 amount) external',
  'function allocateToTerm(uint256 amount) external',
  'function executeDrawdown(address borrower, uint256 amount) external',
  'function recordRepayment(address borrower, uint256 amount) external',
  'function harvestYield(address strategy) external',
  'function getBalance(address token) view returns (uint256)',
  'event AllocationToFlex(uint256 amount)',
  'event AllocationToTerm(uint256 amount)',
  'event DrawdownExecuted(address indexed borrower, uint256 amount)',
  'event RepaymentRecorded(address indexed borrower, uint256 amount)',
  'event YieldHarvested(address indexed strategy, uint256 amount)',
];
