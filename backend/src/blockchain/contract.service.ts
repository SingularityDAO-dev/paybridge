import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Contract, Interface, JsonRpcProvider } from 'ethers';
import { BlockchainProviderService } from './blockchain-provider.service';

@Injectable()
export class ContractService {
  private readonly logger = new Logger(ContractService.name);
  private contracts: Map<string, Contract> = new Map();

  constructor(
    private readonly configService: ConfigService,
    private readonly providerService: BlockchainProviderService,
  ) {
    this.initializeContracts();
  }

  private initializeContracts(): void {
    const provider = this.providerService.getEthersProvider();
    const contracts = this.configService.get('blockchain.contracts');

    // Load Flex Pool contract
    if (contracts.flexPool && contracts.flexPool !== '0x0000000000000000000000000000000000000000') {
      this.loadContract('flexPool', contracts.flexPool, this.getFlexPoolABI(), provider);
    }

    // Load Term Pool contract
    if (contracts.termPool && contracts.termPool !== '0x0000000000000000000000000000000000000000') {
      this.loadContract('termPool', contracts.termPool, this.getTermPoolABI(), provider);
    }

    // Load PB Token contract
    if (contracts.pbToken && contracts.pbToken !== '0x0000000000000000000000000000000000000000') {
      this.loadContract('pbToken', contracts.pbToken, this.getPBTokenABI(), provider);
    }

    // Load Treasury contract
    if (contracts.treasury && contracts.treasury !== '0x0000000000000000000000000000000000000000') {
      this.loadContract('treasury', contracts.treasury, this.getTreasuryABI(), provider);
    }

    // Load Liabify EWA contract
    if (contracts.liabifyEwa && contracts.liabifyEwa !== '0x0000000000000000000000000000000000000000') {
      this.loadContract('liabifyEwa', contracts.liabifyEwa, this.getLiabifyABI(), provider);
    }

    this.logger.log(`Initialized ${this.contracts.size} contracts`);
  }

  private loadContract(name: string, address: string, abi: any, provider: JsonRpcProvider): void {
    try {
      const contract = new Contract(address, abi, provider);
      this.contracts.set(name, contract);
      this.logger.log(`Loaded contract: ${name} at ${address}`);
    } catch (error) {
      this.logger.error(`Failed to load contract ${name}:`, error.message);
    }
  }

  getContract(name: string): Contract | undefined {
    return this.contracts.get(name);
  }

  getContractAddress(name: string): string | undefined {
    const contract = this.contracts.get(name);
    return contract?.target as string;
  }

  // ABI definitions (simplified - full ABIs would be loaded from JSON files)
  private getFlexPoolABI(): any[] {
    return [
      'function deposit(uint256 amount) external returns (uint256 shares)',
      'function withdraw(uint256 shares) external returns (uint256 assets)',
      'function totalAssets() external view returns (uint256)',
      'function totalSupply() external view returns (uint256)',
      'function balanceOf(address account) external view returns (uint256)',
      'function convertToShares(uint256 assets) external view returns (uint256)',
      'function convertToAssets(uint256 shares) external view returns (uint256)',
      'function harvestYield() external',
      'event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)',
      'event Withdraw(address indexed sender, address indexed receiver, address indexed owner, uint256 assets, uint256 shares)',
      'event YieldHarvested(uint256 amount, uint256 timestamp)',
    ];
  }

  private getTermPoolABI(): any[] {
    return [
      'function deposit(uint256 amount, uint256 maturity) external returns (uint256 positionId)',
      'function redeem(uint256 positionId) external returns (uint256 amount)',
      'function getPosition(uint256 positionId) external view returns (tuple(uint256 amount, uint256 maturity, uint256 yieldRate, bool redeemed))',
      'function calculateYield(uint256 positionId) external view returns (uint256)',
      'event TermDeposit(address indexed user, uint256 indexed positionId, uint256 amount, uint256 maturity)',
      'event TermRedeem(address indexed user, uint256 indexed positionId, uint256 amount, uint256 yield)',
    ];
  }

  private getPBTokenABI(): any[] {
    return [
      'function name() external view returns (string)',
      'function symbol() external view returns (string)',
      'function decimals() external view returns (uint8)',
      'function totalSupply() external view returns (uint256)',
      'function balanceOf(address account) external view returns (uint256)',
      'function transfer(address to, uint256 amount) external returns (bool)',
      'function allowance(address owner, address spender) external view returns (uint256)',
      'function approve(address spender, uint256 amount) external returns (bool)',
      'function transferFrom(address from, address to, uint256 amount) external returns (bool)',
      'function mint(address to, uint256 amount) external',
      'function burn(uint256 amount) external',
      'function lock(address account, uint256 amount, uint256 releaseTime) external',
      'function vest(address account, uint256 amount, uint256 startTime, uint256 duration) external',
      'event Transfer(address indexed from, address indexed to, uint256 value)',
      'event Approval(address indexed owner, address indexed spender, uint256 value)',
    ];
  }

  private getTreasuryABI(): any[] {
    return [
      'function deposit(address token, uint256 amount) external',
      'function withdraw(address token, uint256 amount, address to) external',
      'function allocate(address yieldSource, uint256 amount) external',
      'function deallocate(address yieldSource, uint256 amount) external',
      'function getBalance(address token) external view returns (uint256)',
      'function getAllocated(address yieldSource) external view returns (uint256)',
      'event TreasuryDeposit(address indexed token, uint256 amount)',
      'event TreasuryWithdrawal(address indexed token, uint256 amount, address indexed to)',
      'event FundsAllocated(address indexed yieldSource, uint256 amount)',
      'event FundsDeallocated(address indexed yieldSource, uint256 amount)',
    ];
  }

  private getLiabifyABI(): any[] {
    return [
      'function requestDrawdown(uint256 amount, bytes calldata data) external returns (uint256 drawdownId)',
      'function repay(uint256 drawdownId) external payable',
      'function getDrawdown(uint256 drawdownId) external view returns (tuple(uint256 amount, uint256 repaid, uint256 dueDate, bool active))',
      'function getBorrowerStatus(address borrower) external view returns (uint256 creditLimit, uint256 outstanding, uint256 available)',
      'event DrawdownRequested(address indexed borrower, uint256 indexed drawdownId, uint256 amount)',
      'event DrawdownRepaid(address indexed borrower, uint256 indexed drawdownId, uint256 amount)',
    ];
  }
}